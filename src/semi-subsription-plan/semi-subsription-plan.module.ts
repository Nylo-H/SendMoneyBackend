import { Module } from '@nestjs/common';
import { SemiSubsriptionPlanController } from './semi-subsription-plan.controller';
import { SemiSubsriptionPlanService } from './semi-subsription-plan.service';
import { PromotionsModule } from 'src/promotions/promotions.module';
import { AuditModule } from 'src/audit/audit.module';
import { JwtCustomModule } from 'src/jwt/jwt.module';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';

@Module({
  controllers: [SemiSubsriptionPlanController],
  providers: [SemiSubsriptionPlanService,JwtAuthGuard],
  imports: [PromotionsModule,AuditModule,JwtCustomModule],
})
export class SemiSubsriptionPlanModule {}
