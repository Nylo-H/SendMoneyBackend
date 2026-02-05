import { Module } from '@nestjs/common';
import { UserSubscriptionController } from './user-subscription.controller';
import { UserSubscriptionService } from './user-subscription.service';
import { WalletModule } from 'src/wallet/wallet.module';
import { PromotionsModule } from 'src/promotions/promotions.module';
import { AuditModule } from 'src/audit/audit.module';
import { UtilsContextModule } from 'src/utils/utils-context.module';
import { LegderServiceModule } from '../legder-service/legder-service.module';

@Module({
  controllers: [UserSubscriptionController],
  providers: [UserSubscriptionService],
  imports: [
    WalletModule,
    PromotionsModule,
    AuditModule,
    UtilsContextModule,
    LegderServiceModule,
  ],
})
export class UserSubscriptionModule {}
