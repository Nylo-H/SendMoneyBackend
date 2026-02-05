// backend/src/auth/jwt/jwt.service.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as jwt from 'jsonwebtoken';
import * as dotenv from 'dotenv';

dotenv.config();

@Injectable()
export class JwtService {
  private readonly privateKey: string;
  private readonly publicKey: string;
  private readonly accessExpiration: string;
  private readonly refreshExpiration: string;

  constructor() {
    // Lecture des clés depuis le .env
    const privateKeyPath = process.env.JWT_PRIVATE_KEY_PATH;
    const publicKeyPath = process.env.JWT_PUBLIC_KEY_PATH;

    if (!privateKeyPath || !publicKeyPath) {
      throw new Error('JWT_PRIVATE_KEY_PATH et JWT_PUBLIC_KEY_PATH doivent être définis dans le .env');
    }

    this.privateKey = fs.readFileSync(path.resolve(privateKeyPath), 'utf8');
    this.publicKey = fs.readFileSync(path.resolve(publicKeyPath), 'utf8');

    // Expirations depuis le .env (ou valeurs par défaut)
    this.accessExpiration = process.env.JWT_ACCESS_EXPIRATION || '15m';
    this.refreshExpiration = process.env.JWT_REFRESH_EXPIRATION || '2d';
  }

  // Générer un access token
  signAccessToken(payload: object): string {
    return jwt.sign(payload, this.privateKey, {
      algorithm: 'RS256',
      expiresIn: this.accessExpiration,
    });
  }

  // Générer un refresh token
  signRefreshToken(payload: object): string {
    return jwt.sign(payload, this.privateKey, {
      algorithm: 'RS256',
      expiresIn: this.refreshExpiration,
    });
  }

  // Vérifier un access token
  verifyAccessToken(token: string): any {
    try {
      return jwt.verify(token, this.publicKey, { algorithms: ['RS256'] });
    } catch (err) {
      throw new UnauthorizedException('Access token invalide ou expiré');
    }
  }

  // Vérifier un refresh token
  verifyRefreshToken(token: string): any {
    try {
      return jwt.verify(token, this.publicKey, { algorithms: ['RS256'] });
    } catch (err) {
      throw new UnauthorizedException('Refresh token invalide ou expiré');
    }
  }
}
