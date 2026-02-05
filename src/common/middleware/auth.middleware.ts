//backend/src/middleare/authmidlewares

// backend/src/middleware/auth.middleware.ts
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { JwtService } from '../../jwt/jwt.service';
import { PrismaService } from '../../prisma/prisma.service';

export interface RequestWithUser extends Request {
  user?: {
    id: string;
    typeUtilisateur: string;
    permissions: string[];
  };
}

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async use(req: RequestWithUser, res: Response, next: NextFunction) {
    // Logger l'IP
    const ip = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    console.log(`[AuthMiddleware] Request from IP: ${ip} - ${req.method} ${req.originalUrl}`);

    // Autoriser les routes "publiques" sans token
    const publicRoutes = ['/auth/login', '/auth/register'];
    if (publicRoutes.includes(req.path)) {
      return next();
    }

    // Vérifier la présence du token
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Token manquant' });
    }

    const token = authHeader.split(' ')[1];

    try {
      const payload: any = this.jwtService.verifyAccessToken(token);

      // Vérifier le refresh token valide en base
      const storedToken = await this.prisma.refreshToken.findFirst({
        where: {
          userId: payload.sub,
          isRevoked: false,
          expiresAt: { gt: new Date() },
        },
      });

      if (!storedToken) {
        return res.status(401).json({ message: 'Token expiré ou révoqué en base' });
      }

      // Récupérer l'utilisateur et ses permissions
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: {
          roles: {
            include: {
              role: {
                include: {
                  permissions: { include: { permission: true } },
                },
              },
            },
          },
        },
      });

      if (!user) {
        return res.status(401).json({ message: 'Utilisateur non trouvé' });
      }

      const permissions = Array.from(
        new Set(
          user.roles.flatMap((userRole) =>
            userRole.role.permissions.map((p) => `${p.permission.ressource}.${p.permission.action}`),
          ),
        ),
      );

      req.user = {
        id: user.id,
        typeUtilisateur: user.typeUtilisateur,
        permissions,
      };

      next();
    } catch (err) {
      console.error('[AuthMiddleware] Token invalide ou expiré', err);
      return res.status(401).json({ message: 'Token invalide ou expiré' });
    }
  }
}
