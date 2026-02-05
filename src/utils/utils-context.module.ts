import { Module } from '@nestjs/common';
import { RequestContextService } from './request-context.service';

@Module({
  providers: [RequestContextService],
  exports: [RequestContextService], // ← rend le service accessible ailleurs
})
export class UtilsContextModule {}
