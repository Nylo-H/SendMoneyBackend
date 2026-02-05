import { Module } from '@nestjs/common';
import { SuperProviderController } from './super-provider.controller';
import { SuperProviderService } from './super-provider.service';
import { AuditModule } from 'src/audit/audit.module';
import { WalletModule } from 'src/wallet/wallet.module';
import { UtilsContextModule } from 'src/utils/utils-context.module';
import { LegderServiceModule } from 'src/legder-service/legder-service.module';
import { JwtCustomModule } from 'src/jwt/jwt.module';

@Module({
  controllers: [SuperProviderController],
  providers: [SuperProviderService],
  imports: [AuditModule, WalletModule, UtilsContextModule, LegderServiceModule, JwtCustomModule],
})
export class SuperProviderModule {}
