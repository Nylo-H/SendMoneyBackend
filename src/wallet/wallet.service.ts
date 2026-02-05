import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FeeService } from '../fee/fee.service';
import { AuditStatus, Prisma, Wallet as WalletModel } from '@prisma/client';
import { decryptBigInt, encryptBigInt } from '../utils/crypto.util';
import * as bcrypt from 'bcrypt';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../audit/audit.constants';
import { AuditResource } from '../audit/audit.resources';
import { WalletRepository } from 'src/common/repository/walletRepository';
import { WalletTransactionMetadataDto } from './dto/wallet-transaction-meta-data.dto';
import { instanceToPlain } from 'class-transformer';
import { generateReference } from 'src/utils/reference/reference.util';
import { LedgerService } from 'src/legder-service/legder-service.service';
import { ACCOUNT_CODES } from 'src/legder-service/constants/account.constants';
import { TransactionType } from '@prisma/client';

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly feeService: FeeService,
    private readonly auditService: AuditService,
    private readonly walletRepository: WalletRepository,
    private readonly ledgerService: LedgerService,
  ) {}

  async getWalletByUserId(userId: string): Promise<WalletModel | null> {
    return this.walletRepository.getWalletByUserId(userId);
  }

  async verifyPin(userId: string, pin: string): Promise<boolean> {
    const credentials = await this.prisma.credential.findUnique({
      where: { userId },
    });
    if (!credentials?.pinHash) {
      throw new UnauthorizedException('PIN non configuré');
    }

    const isValid = await bcrypt.compare(pin, credentials.pinHash);
    if (!isValid) throw new UnauthorizedException('PIN invalide');
    return true;
  }

  async getWalletsForTransfer(
    tx: Prisma.TransactionClient,
    fromUserId: string,
    toUserId: string,
  ): Promise<{ fromWallet: WalletModel; toWallet: WalletModel }> {
    const [fromWallet, toWallet] = await Promise.all([
      this.walletRepository.getWalletByUserId(fromUserId, tx),
      this.walletRepository.getWalletByUserId(toUserId, tx),
    ]);

    if (!fromWallet || !toWallet)
      throw new NotFoundException('Wallet not found');
    if (fromWallet.userId !== fromUserId)
      throw new ForbiddenException('Unauthorized access to this account');

    return { fromWallet, toWallet };
  }

  async calculateFee(
    operationType: string,
    amountMinor: number,
  ): Promise<number> {
    try {
      return await this.feeService.calculateFee(operationType, amountMinor);
    } catch {
      throw new BadRequestException('Erreur lors du calcul des frais');
    }
  }

  private decryptBalance(encryptedBalance: string): bigint {
    return decryptBigInt(encryptedBalance);
  }

  private encryptBalance(balance: bigint): string {
    return encryptBigInt(balance);
  }

  async updateWalletBalances(
    tx: Prisma.TransactionClient,
    fromWallet: WalletModel,
    toWallet: WalletModel,
    amountMinor: number,
    feeAmount: number,
  ): Promise<void> {
    const fromBalance = this.decryptBalance(fromWallet.balance);
    const toBalance = this.decryptBalance(toWallet.balance);
    const totalDebit = BigInt(amountMinor) + BigInt(Math.round(feeAmount));

    if (fromBalance < totalDebit)
      throw new BadRequestException('Fonds insuffisants (incluant frais)');

    const updatedFromBalance = fromBalance - totalDebit;
    const updatedToBalance = toBalance + BigInt(amountMinor);

    await Promise.all([
      tx.wallet.update({
        where: { id: fromWallet.id },
        data: { balance: this.encryptBalance(updatedFromBalance) },
      }),
      tx.wallet.update({
        where: { id: toWallet.id },
        data: { balance: this.encryptBalance(updatedToBalance) },
      }),
    ]);
  }

  async createTransactionRecords(
    tx: Prisma.TransactionClient,
    fromWallet: WalletModel,
    toWallet: WalletModel,
    amountMinor: number,
    feeAmount: number,
    ref: string,
  ): Promise<void> {
    await tx.transaction.createMany({
      data: [
        {
          userId: fromWallet.userId,
          type: TransactionType.TRANSFER_OUT,
          amountMinor: BigInt(amountMinor),
          amountEncrypted: this.encryptBalance(BigInt(amountMinor)),
          feeMinor: BigInt(Math.round(feeAmount)),
          feeEncrypted: this.encryptBalance(BigInt(Math.round(feeAmount))),
          netMinor: BigInt(amountMinor),
          netEncrypted: this.encryptBalance(BigInt(amountMinor)),
          sourceWalletId: fromWallet.id,
          destinationWalletId: toWallet.id,
          status: 'COMPLETED',
          reference: generateReference(ref, 'OUT'),
        },
        {
          userId: toWallet.userId,
          type: TransactionType.TRANSFER_IN,
          amountMinor: BigInt(amountMinor),
          amountEncrypted: this.encryptBalance(BigInt(amountMinor)),
          feeMinor: BigInt(0),
          feeEncrypted: this.encryptBalance(BigInt(0)),
          netMinor: BigInt(amountMinor),
          netEncrypted: this.encryptBalance(BigInt(amountMinor)),
          sourceWalletId: fromWallet.id,
          destinationWalletId: toWallet.id,
          status: 'COMPLETED',
          reference: generateReference(ref, 'IN'),
        },
      ],
    });
  }

  async logAudit(
    userId: string,
    ipAddress: string,
    amountMinor: number,
    toUserId: string,
    feeAmount: number,
  ): Promise<void> {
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
      this.logger.warn('Audit failed:', error);
    }
  }

  async getTransaction(reference: string): Promise<any> {
    const tx = await this.prisma.transaction.findUnique({
      where: { reference },
    });
    if (!tx) throw new NotFoundException('Transaction not found');

    return {
      ...tx,
      amountMinor: this.decryptBalance(tx.amountMinor as unknown as string),
      feeMinor: this.decryptBalance(tx.feeMinor as unknown as string),
      netMinor: this.decryptBalance(tx.netMinor as unknown as string),
    };
  }

  async creditWallet(
    tx: Prisma.TransactionClient,
    userId: string,
    amountMinor: bigint,
    reference?: string,
    metadata?: WalletTransactionMetadataDto,
  ): Promise<any> {
    if (amountMinor <= 0n) throw new BadRequestException('Montant invalide');

    const wallet = await tx.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new NotFoundException('Wallet non trouvé');

    const updatedBalance = this.decryptBalance(wallet.balance) + amountMinor;

    await tx.wallet.update({
      where: { userId },
      data: { balance: this.encryptBalance(updatedBalance) },
    });

    return tx.transaction.create({
      data: {
        userId,
        type: TransactionType.DEPOSIT,
        amountMinor,
        amountEncrypted: this.encryptBalance(amountMinor),
        feeMinor: 0n,
        feeEncrypted: this.encryptBalance(0n),
        netMinor: amountMinor,
        netEncrypted: this.encryptBalance(amountMinor),
        sourceWalletId: wallet.id,
        destinationWalletId: wallet.id,
        status: 'COMPLETED',
        reference: reference ?? `CR_${Date.now()}`,
        metadatas: metadata ? instanceToPlain(metadata) : undefined,
      },
    });
  }

  async debitWallet(
    tx: Prisma.TransactionClient,
    userId: string,
    amountMinor: bigint,
    reference?: string,
    metadata?: WalletTransactionMetadataDto,
  ): Promise<any> {
    if (amountMinor <= 0n) throw new BadRequestException('Montant invalide');

    const wallet = await this.walletRepository.getWalletByUserId(userId, tx);
    if (!wallet) throw new NotFoundException('Wallet non trouvé');

    const balance = this.decryptBalance(wallet.balance);
    if (balance < amountMinor)
      throw new BadRequestException('Fonds insuffisants');

    const updatedBalance = balance - amountMinor;

    await tx.wallet.update({
      where: { userId },
      data: { balance: this.encryptBalance(updatedBalance) },
    });

    return tx.transaction.create({
      data: {
        userId,
        type: TransactionType.WITHDRAWAL,
        amountMinor,
        amountEncrypted: this.encryptBalance(amountMinor),
        feeMinor: 0n,
        feeEncrypted: this.encryptBalance(0n),
        netMinor: amountMinor,
        netEncrypted: this.encryptBalance(amountMinor),
        sourceWalletId: wallet.id,
        destinationWalletId: wallet.id,
        status: 'COMPLETED',
        reference: reference ?? `DB_${Date.now()}`,
        metadatas: metadata ? instanceToPlain(metadata) : undefined,
      },
    });
  }

  async getUserIdByWalletId(walletId: string): Promise<string> {
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
      select: { userId: true },
    });

    if (!wallet) throw new NotFoundException('Wallet introuvable');

    return wallet.userId;
  }

  async logFeeToLedger(
    tx: Prisma.TransactionClient,
    walletId: string,
    feeAmountMinor: bigint,
    description: string,
  ): Promise<void> {
    if (feeAmountMinor <= 0n) return;

    try {
      const userId = await this.getUserIdByWalletId(walletId);

      const createdTransaction = await tx.transaction.create({
        data: {
          userId,
          type: TransactionType.FEE,
          amountMinor: feeAmountMinor,
          amountEncrypted: this.encryptBalance(feeAmountMinor),
          feeMinor: 0n,
          feeEncrypted: this.encryptBalance(0n),
          netMinor: feeAmountMinor,
          netEncrypted: this.encryptBalance(feeAmountMinor),
          sourceWalletId: walletId,
          destinationWalletId: null,
          status: 'COMPLETED',
          // reference: `FEE_${Date.now()}`,
          reference: generateReference('FEE', Date.now().toString()),
          metadatas: {
            description,
          },
        },
      });

      await this.ledgerService.recordTransaction(tx, {
        transactionId: createdTransaction.id,
        walletId,
        debitAccountId: ACCOUNT_CODES.CENTRAL,
        creditAccountId: ACCOUNT_CODES.FEES,
        amountMinor: feeAmountMinor.toString(),
        description: description ?? 'Frais appliqués',
      });
    } catch (error) {
      this.logger.error('Erreur lors de la journalisation du frais :', error);
      throw error;
    }
  }

  async getUserWallet(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new NotFoundException('Aucun wallet trouvé');

    return {
      id: wallet.id,
      currency: wallet.currency,
      balance: Number(this.decryptBalance(wallet.balance)),
      createdAt: wallet.createdAt,
      updatedAt: wallet.updatedAt,
    };
  }
}
