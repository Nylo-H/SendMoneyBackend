import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from 'src/audit/audit.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { WalletService } from 'src/wallet/wallet.service';
import { AuditStatus } from '@prisma/client';
import { AuditAction } from 'src/audit/audit.constants';
import { AuditResource } from 'src/audit/audit.resources';
import { decryptBigInt, encryptBigInt } from 'src/utils/crypto.util';
import { ProviderRepository } from 'src/common/repository/providerRepository';
import { v4 as uuidv4 } from 'uuid';
import {
  WalletOperationType,
  WalletTransactionMetadataDto,
} from 'src/wallet/dto/wallet-transaction-meta-data.dto';
import { ACCOUNT_CODES } from 'src/legder-service/constants/account.constants';
import { FeeOperationType } from 'src/fee/fee.operations';
import { FeeService } from 'src/fee/fee.service';
import { LedgerService } from 'src/legder-service/legder-service.service';
import { ProviderClientOperationDto } from './dto/provider-client-opertion.dto';

@Injectable()
export class ProviderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly walletService: WalletService,
    private readonly providerRepository: ProviderRepository,
    private readonly feeService: FeeService,
    private readonly ledgerService: LedgerService,
  ) {}

  // ===========================================================
  // DEPOT CLIENT
  // ===========================================================
  async depositClient(
    operatorUserId: string,
    dto: ProviderClientOperationDto,
    ip: string,
  ) {
    try {
      console.log('💰 Dépôt reçu DTO:', dto);

      return await this.prisma.$transaction(async (tx) => {
        const context = await this.prepareOperationContext(tx, dto);
        const result = await this.applyDepositLogic(tx, context);

        await this.auditService.log({
          userId: operatorUserId,
          action: AuditAction.DEPOSIT,
          resourceType: AuditResource.WALLET,
          ipAddress: ip,
          newState: result.auditState,
          comment: result.comment,
          status: AuditStatus.SUCCESS,
        });

        return result.response;
      });
    } catch (error) {
      console.error('❌ Erreur dépôt provider:', error);

      await this.auditService.log({
        userId: operatorUserId,
        action: AuditAction.DEPOSIT,
        resourceType: AuditResource.WALLET,
        ipAddress: ip,
        comment: `Échec dépôt provider: ${error.message}`,
        status: AuditStatus.FAILURE,
      });
      throw error;
    }
  }

  // ===========================================================
  // RETRAIT CLIENT
  // ===========================================================
  async withdrawClient(
    operatorUserId: string,
    dto: ProviderClientOperationDto,
    ip: string,
  ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const context = await this.prepareOperationContext(tx, dto);
        const result = await this.applyWithdrawalLogic(tx, context);

        await this.auditService.log({
          userId: operatorUserId,
          action: AuditAction.WITHDRAWAL,
          resourceType: AuditResource.WALLET,
          ipAddress: ip,
          newState: result.auditState,
          comment: result.comment,
          status: AuditStatus.SUCCESS,
        });

        return result.response;
      });
    } catch (error) {
      await this.auditService.log({
        userId: operatorUserId,
        action: AuditAction.WITHDRAWAL,
        resourceType: AuditResource.WALLET,
        ipAddress: ip,
        comment: `Échec retrait provider: ${error.message}`,
        status: AuditStatus.FAILURE,
      });
      throw error;
    }
  }

  // ===========================================================
  // LOGIQUE COMMUNE (préparation + ledger)
  // ===========================================================

  private async prepareOperationContext(tx, dto: ProviderClientOperationDto) {
    const provider = await this.providerRepository.getProviderByUserIdOrThrow(
      dto.providerId,
      tx,
    );
    await this.walletService.verifyPin(dto.clientUserId, dto.pin);
    const amount = BigInt(dto.amount);
    const transactionId = dto.reference ?? uuidv4();
    return { provider, amount, transactionId, dto };
  }

  private async getClientWallet(clientUserId: string) {
    const clientWallet = await this.prisma.wallet.findUnique({
      where: { userId: clientUserId },
    });
    if (!clientWallet) {
      throw new NotFoundException(
        `Aucun portefeuille trouvé pour l'utilisateur ${clientUserId}`,
      );
    }
    return clientWallet;
  }

  // ===========================================================
  // DEPOT LOGIC
  // ===========================================================
  private async applyDepositLogic(tx, context) {
    const { provider, amount, dto } = context;
    const balance = decryptBigInt(provider.cashDeposit);

    if (balance < amount)
      throw new BadRequestException('Fonds du provider insuffisants (dépôt)');

    const feeAmountNumber = await this.feeService.calculateFee(
      FeeOperationType.DEPOSIT,
      Number(amount),
    );
    const feeAmount = BigInt(Math.round(feeAmountNumber * 100));
    const netAmount = amount - feeAmount;

    await tx.provider.update({
      where: { userId: provider.userId },
      data: { cashDeposit: encryptBigInt(balance - amount) },
    });

    const metadata: WalletTransactionMetadataDto = {
      providerId: provider.userId,
      superProviderId: provider.superProviderId,
      type: WalletOperationType.CASH_IN,
    };

    // ✅ On récupère la transaction réellement créée
    const createdTransaction = await this.walletService.creditWallet(
      tx,
      dto.clientUserId,
      netAmount,
      undefined, // ou dto.reference si tu veux garder une référence logique
      metadata,
    );

    // ✅ On passe le vrai transaction.id ici
    await this.recordLedgerDeposit(
      tx,
      dto,
      netAmount,
      feeAmount,
      createdTransaction.id, // ⚡ clé étrangère valide
      provider,
    );

    return {
      response: {
        success: true,
        type: 'DEPOSIT',
        amount: amount.toString(),
        netAmount: netAmount.toString(),
        feeAmount: feeAmount.toString(),
      },
      auditState: { clientId: dto.clientUserId, amount, netAmount, feeAmount },
      comment: `Provider ${provider.userId} a déposé ${amount} pour le client`,
    };
  }

  private async recordLedgerDeposit(
    tx,
    dto,
    netAmount: bigint,
    feeAmount: bigint,
    transactionId: string,
    provider,
  ) {
    const clientWallet = await this.getClientWallet(dto.clientUserId);

    await this.ledgerService.recordTransaction(tx, {
      transactionId,
      walletId: clientWallet.id,
      debitAccountId: ACCOUNT_CODES.CENTRAL,
      creditAccountId: ACCOUNT_CODES.USER_WALLET,
      amountMinor: netAmount.toString(),
      description: `Dépôt net pour le client ${provider.userId}`,
    });

    if (feeAmount > 0n) {
      await this.ledgerService.recordTransaction(tx, {
        transactionId,
        walletId: dto.clientUserId,
        debitAccountId: ACCOUNT_CODES.CENTRAL,
        creditAccountId: ACCOUNT_CODES.FEES,
        amountMinor: feeAmount.toString(),
        description: `Frais sur dépôt client ${provider.userId}`,
      });
    }
  }

  // ===========================================================
  // RETRAIT LOGIC
  // ===========================================================
  private async applyWithdrawalLogic(tx, context) {
    const { provider, amount, transactionId, dto } = context;
    const balance = decryptBigInt(provider.cashWithdrawal);

    if (balance < amount)
      throw new BadRequestException('Fonds du provider insuffisants (retrait)');

    const feeAmountNumber = await this.feeService.calculateFee(
      FeeOperationType.WITHDRAW,
      Number(amount),
    );
    const feeAmount = BigInt(Math.floor(feeAmountNumber));
    const netAmount = amount - feeAmount;

    if (netAmount <= 0n)
      throw new BadRequestException('Montant après frais invalide');

    await tx.provider.update({
      where: { userId: provider.userId },
      data: { cashWithdrawal: encryptBigInt(balance - amount) },
    });

    const metadata = {
      providerId: provider.userId,
      superProviderId: provider.superProviderId,
      type: WalletOperationType.CASH_OUT,
    };

    const createdTransaction = await this.walletService.debitWallet(
      tx,
      dto.clientUserId,
      netAmount,
      undefined,
      metadata,
    );

    await this.recordLedgerWithdrawal(
      tx,
      dto,
      netAmount,
      feeAmount,
      createdTransaction.id,
      provider,
    );

    return {
      response: {
        success: true,
        type: 'WITHDRAWAL',
        amount: netAmount.toString(),
        feeAmount: feeAmount.toString(),
      },
      auditState: { clientId: dto.clientUserId, amount, netAmount, feeAmount },
      comment: `Provider ${provider.userId} a effectué un retrait pour le client`,
    };
  }

  private async recordLedgerWithdrawal(
    tx,
    dto,
    netAmount: bigint,
    feeAmount: bigint,
    transactionId: string,
    provider,
  ) {
    const clientWallet = await this.getClientWallet(dto.clientUserId);

    await this.ledgerService.recordTransaction(tx, {
      transactionId,
      walletId: clientWallet.id,
      debitAccountId: ACCOUNT_CODES.USER_WALLET,
      creditAccountId: ACCOUNT_CODES.CENTRAL,
      amountMinor: netAmount.toString(),
      description: `Retrait net client ${provider.userId}`,
    });

    if (feeAmount > 0n) {
      await this.ledgerService.recordTransaction(tx, {
        transactionId,
        walletId: dto.clientUserId,
        debitAccountId: ACCOUNT_CODES.CENTRAL,
        creditAccountId: ACCOUNT_CODES.FEES,
        amountMinor: feeAmount.toString(),
        description: `Frais de retrait client ${provider.userId}`,
      });
    }
  }

  //Voir sa Balance
  async getProviderBalance(userId: string) {
    // Récupération du provider lié à l'utilisateur
    const provider = await this.prisma.provider.findUnique({
      where: { userId },
      select: {
        cashDeposit: true,
        cashWithdrawal: true,
      },
    });

    if (!provider) {
      throw new NotFoundException('Provider non trouvé pour cet utilisateur');
    }

    // 🔐 Déchiffrement sécurisé des montants
    const cashDeposit = decryptBigInt(provider.cashDeposit);
    const cashWithdrawal = decryptBigInt(provider.cashWithdrawal);

    const netBalance = cashDeposit - cashWithdrawal;

    return {
      cashDeposit: cashDeposit.toString(),
      cashWithdrawal: cashWithdrawal.toString(),
      netBalance: netBalance.toString(),
    };
  }
}
