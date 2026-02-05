import { Module } from '@nestjs/common';
import { FeeController } from './fee.controller';
import { FeeService } from './fee.service';
import { AuditModule } from 'src/audit/audit.module';
import { UtilsContextModule } from 'src/utils/utils-context.module';
import { JwtCustomModule } from 'src/jwt/jwt.module';

@Module({
  controllers: [FeeController],
  providers: [FeeService],
  exports: [FeeService],
  imports: [AuditModule, UtilsContextModule, JwtCustomModule],
})
export class FeeModule {}
