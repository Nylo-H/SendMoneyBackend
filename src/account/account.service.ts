import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma, AuditStatus, TransactionType } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { LedgerService } from 'src/legder-service/legder-service.service';
import { AuditService } from 'src/audit/audit.service';
import { CentralRechargeDto } from './dto/central-recharge.dto';
import { ACCOUNT_CODES } from 'src/legder-service/constants/account.constants';
import { AuditAction } from 'src/audit/audit.constants';
import { AuditResource } from 'src/audit/audit.resources';
import crypto from 'crypto';

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledgerService: LedgerService,
    private readonly auditService: AuditService,
  ) {}

  private validateAmount(amount: bigint) {
    if (amount <= 0n) {
      throw new BadRequestException(
        'Le montant de recharge doit être positif.',
      );
    }
  }

  private async getCentralAccount(tx: Prisma.TransactionClient) {
    const account = await tx.account.findUnique({
      where: { code: ACCOUNT_CODES.CENTRAL },
    });

    if (!account) {
      throw new BadRequestException('Compte CENTRAL introuvable.');
    }
    return account;
  }

  private async updateCentralBalance(
    tx: Prisma.TransactionClient,
    newBalance: bigint,
  ) {
    await tx.account.update({
      where: { code: ACCOUNT_CODES.CENTRAL },
      data: { balance: newBalance },
    });
  }

  private async createLedgerTransaction(
    tx: Prisma.TransactionClient,
    transactionId: string,
    amount: bigint,
    description: string,
  ) {
    await this.ledgerService.recordTransaction(tx, {
      transactionId,
      walletId: null,
      internalTransaction: true,
      debitAccountId: ACCOUNT_CODES.CENTRAL,
      creditAccountId: ACCOUNT_CODES.CENTRAL,
      amountMinor: amount.toString(),
      description,
    });
  }

  private async createTransactionRecord(
    tx: Prisma.TransactionClient,
    operatorUserId: string,
    dto: CentralRechargeDto,
    amount: bigint,
  ) {
    const transaction = await tx.transaction.create({
      data: {
        userId: operatorUserId,
        type: TransactionType.REFUND,
        amountMinor: amount,
        amountEncrypted: amount.toString(),
        feeMinor: 0n,
        feeEncrypted: '0',
        netMinor: amount,
        netEncrypted: amount.toString(),
        sourceWalletId: null,
        destinationWalletId: null,
        status: 'COMPLETED',
        reference: dto.reference,
        metadatas: {
          description: dto.description ?? 'Recharge manuelle du compte CENTRAL',
        },
      },
    });

    return transaction;
  }

  private async createAuditLog(
    operatorUserId: string,
    ip: string,
    amount: bigint,
    reference: string,
  ) {
    await this.auditService.log({
      userId: operatorUserId,
      ipAddress: ip,
      action: AuditAction.DEPOSIT,
      resourceType: AuditResource.ACCOUNT_CENTRAL,
      status: AuditStatus.SUCCESS,
      comment: `Recharge de ${amount} dans le compte CENTRAL (Ref: ${reference})`,
    });
  }

  /**
   * 💰 Recharge le compte CENTRAL avec un montant donné
   *
   * @param dto - Données de la recharge (montant, référence, description)
   * @param operatorUserId - ID de l’utilisateur qui effectue la recharge
   * @param ip - Adresse IP de l’opérateur
   */
  async rechargeCentral(
    dto: CentralRechargeDto,
    operatorUserId: string,
    ip: string,
  ) {
    try {
      const amount = BigInt(dto.amountMinor);
      this.validateAmount(amount);

      return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        const centralAccount = await this.getCentralAccount(tx);

        const newBalance = centralAccount.balance + amount;
        await this.updateCentralBalance(tx, newBalance);

        const createdTransaction = await this.createTransactionRecord(
          tx,
          operatorUserId,
          dto,
          amount,
        );

        const description =
          dto.description ??
          `Recharge du compte CENTRAL (Ref: ${dto.reference})`;

        await this.createLedgerTransaction(
          tx,
          createdTransaction.id,
          amount,
          description,
        );

        await this.createAuditLog(operatorUserId, ip, amount, dto.reference);

        return {
          success: true,
          message: 'Recharge du compte CENTRAL effectuée avec succès.',
          newBalance: newBalance.toString(),
          reference: dto.reference,
        };
      });
    } catch (error) {
      console.error(error);
      // Log error here if needed
      if (error instanceof BadRequestException) {
        throw error; // Known validation errors pass through
      }
      // Unexpected errors
      throw new InternalServerErrorException(
        'Erreur lors de la recharge du compte CENTRAL.',
      );
    }
  }
}
