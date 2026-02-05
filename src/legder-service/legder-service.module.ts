import { Module } from '@nestjs/common';
import { LegderServiceController } from './legder-service.controller';
import { LedgerService } from './legder-service.service';
import { AccountService } from './account.service';

@Module({
  controllers: [LegderServiceController],
  providers: [LedgerService, AccountService],
  exports: [LedgerService, AccountService],
})
export class LegderServiceModule {}
