import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_KYC_KEY } from '../decorators/require-kyc.decorator';

@Injectable()
export class KycGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // ✅ Vérifie si la route exige la KYC
    const requireKyc = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_KYC_KEY,
      [context.getHandler(), context.getClass()],
    );

    // 👉 Si la route n’exige pas de KYC, on laisse passer
    if (!requireKyc) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // ⚠️ Vérifie que l’utilisateur est bien authentifié
    if (!user) {
      throw new ForbiddenException('Utilisateur non authentifié.');
    }

    // ✅ Les rôles qui n’ont pas besoin de KYC
    const exemptedRoles = ['admin', 'superadmin', 'agent'];
    if (exemptedRoles.includes(user.typeUtilisateur)) {
      return true;
    }

    // ⚠️ Les autres doivent avoir la KYC validée
    if (!user.isKycVerified) {
      throw new ForbiddenException(
        'Votre KYC n’est pas encore validée. Vous pouvez seulement recharger votre compte ou souscrire un abonnement.',
      );
    }

    return true;
  }
}
