import { Module } from '@nestjs/common';
import { SavingsController } from './savings.controller';
import { SavingsService } from './savings.service';
import { AuditModule } from '../audit/audit.module';
import { FeeModule } from 'src/fee/fee.module';
import { WalletModule } from 'src/wallet/wallet.module';
import { LegderServiceModule } from '../legder-service/legder-service.module';
import { UtilsContextModule } from 'src/utils/utils-context.module';

@Module({
  controllers: [SavingsController],
  providers: [SavingsService],
  imports: [
    AuditModule,
    FeeModule,
    WalletModule,
    LegderServiceModule,
    UtilsContextModule,
  ],
})
export class SavingsModule {}
