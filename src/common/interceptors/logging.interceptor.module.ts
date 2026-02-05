import { Global, Module } from '@nestjs/common';
import { LoggingInterceptor } from './logging.interceptor';
import { GlobalExceptionFilter } from '../filters/global-exception.filter';

@Module({
  providers: [LoggingInterceptor, GlobalExceptionFilter],
  exports: [LoggingInterceptor, GlobalExceptionFilter], // ← rend le service accessible ailleurs
})
export class LoggingInterceptorModule {}
