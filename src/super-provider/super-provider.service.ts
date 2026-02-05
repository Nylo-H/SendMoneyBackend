import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuditStatus,
  Prisma,
  TransactionStatus,
  TransactionType,
} from '@prisma/client';
import { AuditAction } from 'src/audit/audit.constants';
import { AuditResource } from 'src/audit/audit.resources';
import { AuditService } from 'src/audit/audit.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { decryptBigInt, encryptBigInt } from 'src/utils/crypto.util';
import { FundProviderDto } from './dto/fund-provider.dto';
import { RechargeSuperProviderDto } from './dto/recharge-superprovider.dto';
import { LedgerService } from '../legder-service/legder-service.service';
import { generateReference } from 'src/utils/reference/reference.util';
import { ACCOUNT_CODES } from 'src/legder-service/constants/account.constants';
@Injectable()
export class SuperProviderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly ledgerService: LedgerService,
  ) {}

  // --- Chargement des entités SuperProvider et Provider ---

  async getSuperProviderAndProvider(
    superProviderId: string,
    providerId: string,
  ) {
    const [superProvider, provider] = await Promise.all([
      this.prisma.superprovider.findUnique({
        where: { userId: superProviderId },
      }),
      this.prisma.provider.findUnique({ where: { userId: providerId } }),
    ]);
    if (!superProvider || !provider)
      throw new NotFoundException('SuperProvider ou Provider introuvable');
    return { superProvider, provider };
  }

  // --- Vérification des fonds disponibles dans SuperProvider ---

  validateSuperProviderFunds(superFunds: bigint, amount: bigint) {
    if (superFunds < amount)
      throw new BadRequestException('Fonds insuffisants chez le SuperProvider');
  }

  // --- Récupération du solde courant du Provider selon le type de fonds ---

  getCurrentProviderBalance(
    provider: any,
    fundType: 'DEPOSIT' | 'WITHDRAWAL',
  ): bigint {
    return fundType === 'DEPOSIT'
      ? decryptBigInt(provider.cashDeposit)
      : decryptBigInt(provider.cashWithdrawal);
  }

  // --- Mise à jour des fonds chargés au SuperProvider et Provider en transaction ---

  async updateFundsTransaction(
    tx: any,
    superProviderId: string,
    providerId: string,
    superFunds: bigint,
    providerCurrentBalance: bigint,
    amount: bigint,
    fundType: 'DEPOSIT' | 'WITHDRAWAL',
  ) {
    await tx.superprovider.update({
      where: { userId: superProviderId },
      data: { fundsAmount: encryptBigInt(superFunds - amount) },
    });

    await tx.provider.update({
      where: { userId: providerId },
      data:
        fundType === 'DEPOSIT'
          ? { cashDeposit: encryptBigInt(providerCurrentBalance + amount) }
          : { cashWithdrawal: encryptBigInt(providerCurrentBalance + amount) },
    });
  }

  // --- Log d'audit ---

  async logFundProviderAudit(
    userId: string,
    userIpAddress: string,
    superProviderId: string,
    providerId: string,
    fundType: 'DEPOSIT' | 'WITHDRAWAL',
    amount: bigint,
    newBalance: bigint,
  ) {
    await this.auditService.log({
      userId,
      action: AuditAction.FUND_PROVIDER,
      resourceType: AuditResource.PROVIDER,
      ipAddress: userIpAddress,
      newState: { providerId, fundType, newBalance },
      comment: `SuperProvider ${superProviderId} a approvisionné ${amount} (${fundType})`,
      status: AuditStatus.SUCCESS,
    });
  }

  // --- Méthode principale pour approvisionner un Provider depuis un SuperProvider ---

  async fundProvider(
    superProviderId: string,
    dto: FundProviderDto & { fundType: 'DEPOSIT' | 'WITHDRAWAL' },
    userId: string,
    userIpAddress: string,
  ) {
    try {
      const { superProvider, provider } =
        await this.getSuperProviderAndProvider(superProviderId, dto.providerId);

      const superFunds = decryptBigInt(superProvider.fundsAmount);
      const amount = BigInt(dto.amount);

      this.validateSuperProviderFunds(superFunds, amount);

      const currentProviderBalance = this.getCurrentProviderBalance(
        provider,
        dto.fundType,
      );

      await this.prisma.$transaction(async (tx) => {
        await this.updateFundsTransaction(
          tx,
          superProviderId,
          dto.providerId,
          superFunds,
          currentProviderBalance,
          amount,
          dto.fundType,
        );

        await this.logFundProviderAudit(
          userId,
          userIpAddress,
          superProviderId,
          dto.providerId,
          dto.fundType,
          amount,
          currentProviderBalance + amount,
        );

        const txRecord = await tx.transaction.create({
          data: {
            userId: superProviderId, // initiateur
            type:
              dto.fundType === 'DEPOSIT'
                ? TransactionType.FUND_PROVIDER_DEPOSIT
                : TransactionType.FUND_PROVIDER_WITHDRAWAL,

            amountMinor: amount,
            amountEncrypted: encryptBigInt(amount),
            netMinor: amount,
            netEncrypted: encryptBigInt(amount),
            status: TransactionStatus.COMPLETED,
            reference: generateReference('FUND', 'SUPERPROVIDER'), // méthode pour créer une référence unique visible
          },
        });

        await this.ledgerService.recordTransaction(tx, {
          transactionId: txRecord.id,
          walletId: null, // interne
          internalTransaction: true,
          debitAccountId: ACCOUNT_CODES.SUPER_PROVIDER,
          // creditAccountId:
          //   dto.fundType === 'DEPOSIT'
          //     ? ACCOUNT_CODES.PROVIDER_CASH_DEPOSIT
          //     : ACCOUNT_CODES.PROVIDER_CASH_WITHDRAWAL,
          creditAccountId: ACCOUNT_CODES.PROVIDER, // interne
          amountMinor: amount.toString(),
          description: `Approvisionnement du Provider ${dto.providerId} par le SuperProvider ${superProviderId} de ${amount} (${dto.fundType})`,
        });
      });

      return {
        success: true,
        fundedAmount: amount.toString(),
        fundType: dto.fundType,
      };
    } catch (error) {
      console.error('Erreur dans fundProvider:', error);
      throw error instanceof Error
        ? error
        : new BadRequestException('Erreur inconnue');
    }
  }

  // --- Recharge du SuperProvider ---

  // Récupération du SuperProvider
  async getSuperProvider(superProviderId: string) {
    const superProvider = await this.prisma.superprovider.findUnique({
      where: { userId: superProviderId },
    });
    if (!superProvider)
      throw new NotFoundException('SuperProvider introuvable');
    return superProvider;
  }

  // Log d'audit pour recharge
  async logRechargeAudit(
    userId: string,
    oldFunds: bigint,
    newFunds: bigint,
    amount: bigint,
  ) {
    await this.auditService.log({
      userId,
      action: AuditAction.RECHARGE_SUPERPROVIDER,
      resourceType: AuditResource.SUPERPROVIDER,
      oldState: { funds: oldFunds.toString() },
      newState: { funds: newFunds.toString() },
      comment: `Recharge de ${amount} units`,
      status: AuditStatus.SUCCESS,
    });
  }

  // Méthode principale de recharge du SuperProvider
  async rechargeSuperProvider(
    superProviderId: string,
    dto: RechargeSuperProviderDto,
    operatorUserId: string,
  ) {
    try {
      const superProvider = await this.getSuperProvider(superProviderId);

      const currentFunds = decryptBigInt(superProvider.fundsAmount);
      const amount = BigInt(dto.amount);
      const newFunds = currentFunds + amount;

      await this.prisma.superprovider.update({
        where: { userId: superProviderId },
        data: { fundsAmount: encryptBigInt(newFunds) },
      });

      await this.logRechargeAudit(
        operatorUserId,
        currentFunds,
        newFunds,
        amount,
      );

      return { success: true, newBalance: newFunds.toString() };
    } catch (error) {
      console.error('Erreur dans rechargeSuperProvider:', error);
      throw error instanceof Error
        ? error
        : new BadRequestException('Erreur inconnue');
    }
  }

  //Affichez le solde du SuperProvider
  /**
   * Récupère le solde déchiffré du SuperProvider
   */
  async getSuperProviderBalance(userId: string) {
    // Recherche du superprovider lié à l'utilisateur
    const superProvider = await this.prisma.superprovider.findUnique({
      where: { userId },
      select: { fundsAmount: true },
    });

    if (!superProvider) {
      throw new NotFoundException('SuperProvider introuvable');
    }

    // Déchiffrement du solde
    const funds = decryptBigInt(superProvider.fundsAmount);

    return {
      funds: funds.toString(),
    };
  }
}
