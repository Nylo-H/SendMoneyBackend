import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { RequestWithUser } from '../interfaces/request-with-user.interface';

export interface RequestContextData {
  userId: string;
  email?: string;
  ipAddress: string;
}

export const GetRequestContext = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): RequestContextData => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();

    const userId = request.user?.id;
    if (!userId) throw new Error('User ID is missing');

    let ip = request.auditIp ?? request.ip ?? request.socket?.remoteAddress ?? 'unknown';
    if (ip.startsWith('::ffff:')) ip = ip.replace('::ffff:', '');
    if (ip === '::1') ip = '127.0.0.1';

    return {
      userId,
      email: request.user?.email,
      ipAddress: ip,
    };
  },
);
