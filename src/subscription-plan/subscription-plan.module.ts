import { Module } from '@nestjs/common';
import { SubscriptionPlanController } from './subscription-plan.controller';
import { SubscriptionPlansService } from './subscription-plan.service';
import { PromotionsModule } from 'src/promotions/promotions.module';
import { AuditModule } from 'src/audit/audit.module';
import { JwtCustomModule } from 'src/jwt/jwt.module';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';

@Module({
  controllers: [SubscriptionPlanController],
  providers: [SubscriptionPlansService,JwtAuthGuard],
  imports: [PromotionsModule,AuditModule,JwtCustomModule],
})
export class SubscriptionPlanModule {}
