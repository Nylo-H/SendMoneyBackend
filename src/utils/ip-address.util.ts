// src/utils/ip-address.util.ts
import type { Request } from 'express';

/**
 * Récupère proprement l'adresse IP du client à partir de la requête Express.
 */
export function getClientIp(req: Request): string {
  let ip = req.ip ?? req.socket?.remoteAddress ?? 'unknown';
  if (ip.startsWith('::ffff:')) ip = ip.replace('::ffff:', '');
  if (ip === '::1') ip = '127.0.0.1';
  return ip;
}
