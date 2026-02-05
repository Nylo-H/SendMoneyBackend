// src/common/interceptors/logging.interceptor.ts
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  Logger,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  private maskSensitive(obj: any) {
    if (!obj || typeof obj !== 'object') return obj;
    const cloned = { ...obj };
    ['password', 'token', 'apiKey'].forEach((key) => {
      if (cloned[key]) cloned[key] = '***';
    });
    return cloned;
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const { method, originalUrl, body } = req;
    const startTime = Date.now();

    return next.handle().pipe(
      tap((responseBody) => {
        const res = context.switchToHttp().getResponse();
        const statusCode = res.statusCode;
        const duration = Date.now() - startTime;

        // Masquage des champs sensibles
        const safeRequest = this.maskSensitive(body);
        const safeResponse = this.maskSensitive(responseBody);

        // Log “Laravel-style”
        const log = `[HTTP] ${method} ${originalUrl} ${statusCode} - ${duration}ms\nRequest: ${JSON.stringify(
          safeRequest,
        )}\nResponse: ${JSON.stringify(safeResponse)}\n`;
        this.logger.log(log);
      }),
    );
  }
}
