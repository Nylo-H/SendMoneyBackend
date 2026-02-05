// backend/src/auth/decorators/get-user.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { RequestWithUser } from '../guards/jwt-auth.guard';

export const GetUser = createParamDecorator(
  (data: keyof RequestWithUser['user'] | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (!user) return null;

    // Si un champ spécifique est demandé, retourne uniquement ce champ
    if (data) {
      return user[data];
    }

    // Sinon retourne l'objet complet
    return user;
  },
);
