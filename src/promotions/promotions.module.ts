import { Module } from '@nestjs/common';
import { PromotionsController } from './promotions.controller';
import { PromotionsService } from './promotions.service';
import { PromotionEngineService } from './promotion-engine.service';
import { AuditModule } from 'src/audit/audit.module';
import { JwtCustomModule } from 'src/jwt/jwt.module';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';

@Module({
  controllers: [PromotionsController],
  providers: [PromotionsService, PromotionEngineService,JwtAuthGuard],
  exports: [PromotionEngineService],
  imports: [PromotionsModule,AuditModule,JwtCustomModule,],

})
export class PromotionsModule {}
