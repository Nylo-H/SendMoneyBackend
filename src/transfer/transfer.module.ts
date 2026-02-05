import { Module } from '@nestjs/common';
import { TransferController } from './transfer.controller';
import { TransferService } from './transfer.service';
import { FeeModule } from 'src/fee/fee.module';
import { AuditModule } from 'src/audit/audit.module';
import { WalletModule } from 'src/wallet/wallet.module';

@Module({
  controllers: [TransferController],
  providers: [TransferService],
  imports: [FeeModule, AuditModule, WalletModule],
})
export class TransferModule {}
