import { Injectable, BadRequestException } from '@nestjs/common';
import type { RequestWithUser } from 'src/auth/guards/jwt-auth.guard';

@Injectable()
export class RequestContextService {
  /**
   * Récupère l'ID de l'utilisateur connecté
   */
  getUserId(req: RequestWithUser): string {
    const userId = req.user?.id;
    if (!userId) throw new BadRequestException('User not authenticated');
    return userId;
  }

  /**
   * Récupère l'adresse IP de la requête
   */
  getIp(req: RequestWithUser): string {
    let ip = req.auditIp ?? req.ip ?? req.socket?.remoteAddress ?? 'unknown';
    if (typeof ip === 'string' && ip.startsWith('::ffff:')) ip = ip.replace('::ffff:', '');
    if (ip === '::1') ip = '127.0.0.1';
    return ip;
  }

  /**
   * Récupère le User-Agent
   */
  getUserAgent(req: RequestWithUser): string {
    return req.headers['user-agent'] ?? 'unknown';
  }

  /**
   * Récupère l'ID de session depuis les headers
   */
  getSessionId(req: RequestWithUser): string {
    return (req.headers['x-session-id'] as string) ?? 'unknown';
  }
}
