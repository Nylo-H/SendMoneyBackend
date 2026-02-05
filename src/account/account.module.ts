import { Module } from '@nestjs/common';
import { AccountController } from './account.controller';
import { AccountService } from './account.service';
import { LegderServiceModule } from 'src/legder-service/legder-service.module';
import { AuditModule } from 'src/audit/audit.module';
import { JwtCustomModule } from 'src/jwt/jwt.module';
import { UtilsContextModule } from 'src/utils/utils-context.module';

@Module({
  controllers: [AccountController],
  providers: [AccountService],
  imports: [
    LegderServiceModule,
    AuditModule,
    JwtCustomModule,
    UtilsContextModule,
  ],
})
export class AccountModule {}
