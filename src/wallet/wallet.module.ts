import { Module } from '@nestjs/common';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';
import { FeeModule } from 'src/fee/fee.module';
import { AuditModule } from 'src/audit/audit.module';
import { RepositoryModule } from 'src/common/repository/repository.module';
import { LegderServiceModule } from 'src/legder-service/legder-service.module';
import { JwtCustomModule } from 'src/jwt/jwt.module';

@Module({
  controllers: [WalletController],
  providers: [WalletService],
  imports: [
    FeeModule,
    AuditModule,
    RepositoryModule,
    LegderServiceModule,
    JwtCustomModule,
  ],
  exports: [WalletService],
})
export class WalletModule {}
