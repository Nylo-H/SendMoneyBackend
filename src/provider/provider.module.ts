import { Module } from '@nestjs/common';
import { ProviderController } from './provider.controller';
import { ProviderService } from './provider.service';
import { AuditModule } from 'src/audit/audit.module';
import { WalletModule } from 'src/wallet/wallet.module';
import { UtilsContextModule } from 'src/utils/utils-context.module';
import { RepositoryModule } from 'src/common/repository/repository.module';
import { FeeModule } from 'src/fee/fee.module';
import { LegderServiceModule } from 'src/legder-service/legder-service.module';
import { JwtCustomModule } from 'src/jwt/jwt.module';

@Module({
  controllers: [ProviderController],
  providers: [ProviderService],
  imports: [
    AuditModule,
    WalletModule,
    UtilsContextModule,
    RepositoryModule,
    FeeModule,
    LegderServiceModule,
    JwtCustomModule,
  ],
})
export class ProviderModule {}
