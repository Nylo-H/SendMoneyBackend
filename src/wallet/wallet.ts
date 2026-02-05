/*


import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FeeService } from '../fee/fee.service';
import { TransactionType, AuditStatus, Prisma } from '@prisma/client';
import { decryptBigInt, encryptBigInt } from '../utils/crypto.util';
import * as bcrypt from 'bcrypt';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../audit/audit.constants';
import { AuditResource } from '../audit/audit.resources';
import { WalletRepository } from 'src/common/repository/walletRepository';
import { WalletTransactionMetadataDto } from './dto/wallet-transaction-meta-data.dto';
import { classToPlain, instanceToPlain } from 'class-transformer';
import { generateReference } from 'src/utils/reference/reference.util';
import { LedgerService } from 'src/legder-service/legder-service.service';
import { ACCOUNT_CODES } from 'src/legder-service/constants/account.constants';

@Injectable()
export class WalletService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly feeService: FeeService,
    private readonly auditService: AuditService,
    private readonly walletRepository: WalletRepository,
    private readonly ledgerService: LedgerService,
  ) {}

  async getWalletByUserId(userId: string) {
    try {
      return await this.walletRepository.getWalletByUserId(userId);
    } catch (error) {
      throw error;
    }
  }

  async verifyPin(fromUserId: string, pin: string) {
    try {
      const credentials = await this.prisma.credential.findUnique({
        where: { userId: fromUserId },
      });
      if (!credentials || !credentials.pinHash)
        throw new UnauthorizedException('PIN non configuré');

      const isValidPin = await bcrypt.compare(pin, credentials.pinHash);
      if (!isValidPin) throw new UnauthorizedException('PIN invalide');
      return true;
    } catch (error) {
      throw error;
    }
  }

  async getWalletsForTransfer(tx: any, fromUserId: string, toUserId: string) {
    try {
      const [fromWallet, toWallet] = await Promise.all([
        this.walletRepository.getWalletByUserId(fromUserId, tx),
        this.walletRepository.getWalletByUserId(toUserId, tx),
      ]);
      if (!fromWallet || !toWallet)
        throw new NotFoundException('Wallet not found');
      if (fromWallet.userId !== fromUserId)
        throw new ForbiddenException('Unauthorized access to this account');
      return { fromWallet, toWallet };
    } catch (error) {
      throw error;
    }
  }

  async calculateFee(operationType: string, amountMinor: number) {
    try {
      return await this.feeService.calculateFee(operationType, amountMinor);
    } catch {
      throw new BadRequestException('Erreur lors du calcul des frais');
    }
  }

  async updateWalletBalances(
    tx: any,
    fromWallet: any,
    toWallet: any,
    amountMinor: number,
    feeAmount: number,
  ) {
    try {
      const fromBalance = decryptBigInt(fromWallet.balance);
      const toBalance = decryptBigInt(toWallet.balance);
      const totalDebit = BigInt(amountMinor) + BigInt(Math.round(feeAmount));

      if (fromBalance < totalDebit)
        throw new BadRequestException('Fonds insuffisants (incluant frais)');

      const updatedFromBalance = fromBalance - totalDebit;
      const updatedToBalance = toBalance + BigInt(amountMinor);

      await Promise.all([
        tx.wallet.update({
          where: { id: fromWallet.id },
          data: { balance: encryptBigInt(updatedFromBalance) },
        }),
        tx.wallet.update({
          where: { id: toWallet.id },
          data: { balance: encryptBigInt(updatedToBalance) },
        }),
      ]);
    } catch (error) {
      throw error;
    }
  }

  async createTransactionRecords(
    tx: any,
    fromWallet: any,
    toWallet: any,
    amountMinor: number,
    feeAmount: number,
    ref: string,
  ) {
    try {
      await tx.transaction.createMany({
        data: [
          {
            userId: fromWallet.userId,
            type: TransactionType.TRANSFER_OUT,
            amountMinor: BigInt(amountMinor),
            amountEncrypted: encryptBigInt(BigInt(amountMinor)),
            feeMinor: BigInt(Math.round(feeAmount)),
            feeEncrypted: encryptBigInt(BigInt(Math.round(feeAmount))),
            netMinor: BigInt(amountMinor),
            netEncrypted: encryptBigInt(BigInt(amountMinor)),
            sourceWalletId: fromWallet.id,
            destinationWalletId: toWallet.id,
            status: 'COMPLETED',
            // reference: `${ref}_OUT`,
            reference: generateReference(ref, 'OUT'),
          },
          {
            userId: toWallet.userId,
            type: TransactionType.TRANSFER_IN,
            amountMinor: BigInt(amountMinor),
            amountEncrypted: encryptBigInt(BigInt(amountMinor)),
            feeMinor: BigInt(0),
            feeEncrypted: encryptBigInt(BigInt(0)),
            netMinor: BigInt(amountMinor),
            netEncrypted: encryptBigInt(BigInt(amountMinor)),
            sourceWalletId: fromWallet.id,
            destinationWalletId: toWallet.id,
            status: 'COMPLETED',
            //reference: `${ref}_IN`,
            reference: generateReference(ref, 'IN'),
          },
        ],
      });
    } catch (error) {
      throw error;
    }
  }

  async logAudit(
    userId: string,
    ipAddress: string,
    amountMinor: number,
    toUserId: string,
    feeAmount: number,
  ) {
    try {
      await this.auditService.log({
        userId,
        action: AuditAction.TRANSFER,
        resourceType: AuditResource.WALLET,
        ipAddress,
        comment: `Transfert de ${amountMinor} vers ${toUserId} avec frais ${feeAmount}`,
        status: AuditStatus.SUCCESS,
      });
    } catch (error) {
      console.warn('Audit failed:', error);
    }
  }

  async getTransaction(reference: string) {
    try {
      const tx = await this.prisma.transaction.findUnique({
        where: { reference },
      });
      if (!tx) throw new NotFoundException('Transaction not found');

      return {
        ...tx,
        amountMinor: decryptBigInt(tx.amountMinor as unknown as string),
        feeMinor: decryptBigInt(tx.feeMinor as unknown as string),
        netMinor: decryptBigInt(tx.netMinor as unknown as string),
      };
    } catch (error) {
      throw error;
    }
  }

  async creditWallet(
    tx: Prisma.TransactionClient,
    userId: string,
    amountMinor: bigint,
    reference?: string,
    metadata?: WalletTransactionMetadataDto,
  ) {
    try {
      if (amountMinor <= 0) throw new BadRequestException('Montant invalide');

      const wallet = await tx.wallet.findUnique({ where: { userId } });
      if (!wallet) throw new NotFoundException('Wallet non trouvé');

      const balance = decryptBigInt(wallet.balance);
      const updatedBalance = balance + BigInt(amountMinor);

      await tx.wallet.update({
        where: { userId },
        data: { balance: encryptBigInt(updatedBalance) },
      });

      const transaction = await tx.transaction.create({
        data: {
          userId,
          type: TransactionType.DEPOSIT,
          amountMinor: BigInt(amountMinor),
          amountEncrypted: encryptBigInt(BigInt(amountMinor)),
          feeMinor: BigInt(0),
          feeEncrypted: encryptBigInt(BigInt(0)),
          netMinor: BigInt(amountMinor),
          netEncrypted: encryptBigInt(BigInt(amountMinor)),
          sourceWalletId: wallet.id,
          destinationWalletId: wallet.id,
          status: 'COMPLETED',
          reference: reference ?? `CR_${Date.now()}`,
          metadatas: metadata ? instanceToPlain(metadata) : undefined,
        },
      });

      return transaction;
    } catch (error) {
      throw error;
    }
  }

  async debitWallet(
    tx: Prisma.TransactionClient,
    userId: string,
    amountMinor: bigint,
    reference?: string,
    metadata?: WalletTransactionMetadataDto,
  ) {
    try {
      if (amountMinor <= 0) throw new BadRequestException('Montant invalide');

      const wallet = await this.walletRepository.getWalletByUserId(userId, tx);
      if (!wallet) throw new NotFoundException('Wallet non trouvé');

      const balance = decryptBigInt(wallet.balance);
      if (balance < BigInt(amountMinor))
        throw new BadRequestException('Fonds insuffisants');

      const updatedBalance = balance - BigInt(amountMinor);

      await tx.wallet.update({
        where: { userId },
        data: { balance: encryptBigInt(updatedBalance) },
      });

      const transaction = await tx.transaction.create({
        data: {
          userId,
          type: TransactionType.WITHDRAWAL,
          amountMinor: BigInt(amountMinor),
          amountEncrypted: encryptBigInt(BigInt(amountMinor)),
          feeMinor: BigInt(0),
          feeEncrypted: encryptBigInt(BigInt(0)),
          netMinor: BigInt(amountMinor),
          netEncrypted: encryptBigInt(BigInt(amountMinor)),
          sourceWalletId: wallet.id,
          destinationWalletId: wallet.id,
          status: 'COMPLETED',
          reference: reference ?? `DB_${Date.now()}`,
          metadatas: metadata ? instanceToPlain(metadata) : undefined,
        },
      });

      return transaction;
    } catch (error) {
      throw error;
    }
  }

  async getUserIdByWalletId(walletId: string): Promise<string> {
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
      select: { userId: true },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet introuvable');
    }

    return wallet.userId;
  }

  async logFeeToLedger(
    tx: Prisma.TransactionClient,
    walletId: string,
    feeAmountMinor: bigint,
    description: string,
  ) {
    if (feeAmountMinor <= 0n) return;

    try {
      const userIdentifiant = await this.getUserIdByWalletId(walletId);
      // 🔹 Enregistrer une transaction pour audit/traçabilité
      const createdTransaction = await tx.transaction.create({
        data: {
          userId: userIdentifiant,
          type: TransactionType.FEE,
          amountMinor: feeAmountMinor,
          amountEncrypted: encryptBigInt(feeAmountMinor),
          feeMinor: 0n,
          feeEncrypted: encryptBigInt(0n),
          netMinor: feeAmountMinor,
          netEncrypted: encryptBigInt(feeAmountMinor),
          sourceWalletId: walletId,
          destinationWalletId: null,
          status: 'COMPLETED',
          reference: `FEE_${Date.now()}`,
          metadatas: {
            description,
          },
        },
      });

      // 🔹 Enregistrer une écriture comptable dans le grand livre
      await this.ledgerService.recordTransaction(tx, {
        transactionId: createdTransaction.id,
        walletId,
        debitAccountId: ACCOUNT_CODES.CENTRAL, // l'argent sort du compte central
        creditAccountId: ACCOUNT_CODES.FEES, // il va dans le compte des frais
        amountMinor: feeAmountMinor.toString(),
        description: description ?? 'Frais appliqués',
      });
    } catch (error) {
      console.error('Erreur lors de la journalisation du frais :', error);
      throw error;
    }
  }

  //Afficher le soldes du Wallet
  async getUserWallet(userId: string) {
    try {
      const wallet = await this.prisma.wallet.findUnique({
        where: { userId },
      });
      if (!wallet) throw new NotFoundException('Aucun wallet trouvé');

      return {
        id: wallet.id,
        currency: wallet.currency,
        balance: Number(decryptBigInt(wallet.balance)),
        createdAt: wallet.createdAt,
        updatedAt: wallet.updatedAt,
      };
    } catch (error) {
      console.error('Erreur dans getUserWallet:', error.message);
      throw error;
    }
  }
}



*/
