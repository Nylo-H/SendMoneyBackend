import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { FeeService } from '../fee/fee.service';
import { AuditService } from '../audit/audit.service';
import { TransferDto } from './dto/transfer.dto';
import { AuditAction } from 'src/audit/audit.constants';
import { AuditResource } from 'src/audit/audit.resources';

@Injectable()
export class TransferService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
    private readonly feeService: FeeService,
    private readonly auditService: AuditService,
  ) {}

  async executeTransfer(
    fromUserId: string,
    dto: TransferDto,
    ipAddress: string,
  ) {
    const { toUserId, amountMinor, pin, operationType, reference } = dto;
    const ref = reference ?? `TRF_${Date.now()}`;

    if (fromUserId === toUserId)
      throw new BadRequestException('Impossible de transférer vers soi-même');

    if (amountMinor <= 0)
      throw new BadRequestException('Le montant doit être positif');

    return this.prisma.$transaction(async (tx) => {
      await this.walletService.verifyPin(fromUserId, pin);

      const { fromWallet, toWallet } =
        await this.walletService.getWalletsForTransfer(
          tx,
          fromUserId,
          toUserId,
        );

      const feeAmount = await this.feeService.calculateFee(
        operationType ?? 'TRANSFER',
        amountMinor,
      );

      await this.walletService.updateWalletBalances(
        tx,
        fromWallet,
        toWallet,
        amountMinor,
        feeAmount,
      );

      // 🧾 Comptabilisation du transfert
      await this.walletService.createTransactionRecords(
        tx,
        fromWallet,
        toWallet,
        amountMinor,
        feeAmount,
        ref,
      );

      // 🧾 Comptabilisation du frais
      if (feeAmount > 0) {
        await this.walletService.logFeeToLedger(
          tx,
          fromWallet.id, // le wallet qui a payé le frais
          BigInt(Math.round(feeAmount)),
          `Frais de transfert vers ${toWallet.userId}`,
        );
      }

      //Audit Log
      await this.walletService.logAudit(
        fromUserId,
        ipAddress,
        amountMinor,
        toUserId,
        feeAmount,
      );

      return {
        success: true,
        amount: amountMinor,
        fee: Math.round(feeAmount),
        totalDebited: Number(
          BigInt(amountMinor) + BigInt(Math.round(feeAmount)),
        ),
      };
    });
  }
}
