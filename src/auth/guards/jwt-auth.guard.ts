// backend/src/auth/guards/jwt-auth.guard.ts
import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '../../jwt/jwt.service'; // ton service JWT personnalisé
import { PrismaService } from '../../prisma/prisma.service';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator'; // import du décorateur

export interface RequestWithUser extends Request {
  user?: {
    id: string;
    typeUtilisateur: string;
    permissions: string[];
  };
}

interface JwtPayload {
  sub: string;               // ID de l'utilisateur
  email?: string;
  typeUtilisateur: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector, // nécessaire pour le décorateur @Public()
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();

    // 🔹 0️⃣ Vérifier si la route est publique
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true; // route publique → ignore le JWT

    // 1️⃣ Vérifier si le token est présent
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token manquant');
    }

    const token = authHeader.split(' ')[1];
    let payload: JwtPayload;

    try {
      // 2️⃣ Vérifier si le token est valide
      payload = this.jwtService.verifyAccessToken(token) as JwtPayload;
    } catch (err) {
      console.error('JWT verification failed', err);
      throw new UnauthorizedException('Token invalide ou expiré');
    }

    // 3️⃣ Vérifier dans la base si le refresh token est valide
    const storedToken = await this.prisma.refreshToken.findFirst({
      where: {
        userId: payload.sub,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (!storedToken) {
      throw new UnauthorizedException('Token expiré ou révoqué en base');
    }

    // 4️⃣ Récupérer l'utilisateur avec ses rôles et permissions
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Utilisateur non trouvé');
    }

    // 5️⃣ Extraire les permissions uniques sous forme "ressource.action"
    const permissions = Array.from(
      new Set(
        user.roles.flatMap((userRole) =>
          userRole.role.permissions.map(
            (p) => `${p.permission.ressource}.${p.permission.action}`
          )
        )
      )
    );

    // 6️⃣ Injecter l'utilisateur dans la requête pour les controllers
    req.user = {
      id: user.id,
      typeUtilisateur: user.typeUtilisateur,
      permissions,
    };

    return true;
  }
}
