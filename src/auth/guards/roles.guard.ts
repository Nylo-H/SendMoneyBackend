import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { TypeUtilisateur } from '@prisma/client';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
    const requiredRoles = this.reflector.get<TypeUtilisateur[]>(ROLES_KEY, context.getHandler());
    if (!requiredRoles) {
      // Si la route n'a pas de décorateur @Roles(), on autorise l'accès par défaut.
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user || !requiredRoles.includes(user.typeUtilisateur)) {
      throw new ForbiddenException("Vous n'avez pas les permissions nécessaires pour accéder à cette ressource.");
    }
    return true;
  }
}
  