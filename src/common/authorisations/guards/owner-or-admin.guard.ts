import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

@Injectable()
export class OwnerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const userId = request.user.id; // depuis JWT
    const targetUserId = request.params.userId || request.body.userId;

    if (userId !== targetUserId) {
      throw new ForbiddenException('Accès non autorisé');
    }
    return true;
  }
}
