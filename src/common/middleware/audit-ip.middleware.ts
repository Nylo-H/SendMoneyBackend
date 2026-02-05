
//backend/.\src\common\middleware\audit-ip.middleare.ts
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

declare module 'express' {
  interface Request {
    auditIp?: string; // On ajoute auditIp à la requête
  }
}

@Injectable()
export class AuditIpMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    req.auditIp = this.getClientIp(req);
    next();
  }

  private getClientIp(req: Request): string {
  // Vérifie d’abord X-Forwarded-For (utile derrière proxy/load balancer)
  const xForwardedFor = req.headers['x-forwarded-for'];
  if (typeof xForwardedFor === 'string') {
    return xForwardedFor.split(',')[0].trim();
  }

  // Express remplit déjà req.ip (si trust proxy activé)
  let ip = req.ip || req.socket.remoteAddress || 'unknown';

  // Nettoie ::ffff:127.0.0.1 (IPv6-mappé) en IPv4
  if (ip.startsWith('::ffff:')) {
    ip = ip.replace('::ffff:', '');
  }

  // Localhost IPv6 -> localhost IPv4
  if (ip === '::1') {
    ip = '127.0.0.1';
  }

  return ip;
}

}
