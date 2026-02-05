import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditService } from 'src/audit/audit.service';
import { PromotionEngineService } from 'src/promotions/promotion-engine.service';
import { WalletService } from 'src/wallet/wallet.service';
import { AuditAction } from 'src/audit/audit.constants';
import { AuditResource } from 'src/audit/audit.resources';
import { AuditStatus } from '@prisma/client';
import { LedgerService } from 'src/legder-service/legder-service.service';
import { ACCOUNT_CODES } from 'src/legder-service/constants/account.constants';

@Injectable()
export class UserSubscriptionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly promotionEngine: PromotionEngineService,
    private readonly walletService: WalletService,
    private readonly ledgerService: LedgerService,
  ) {}

  /**
   * Souscription classique avec paiement depuis le wallet
   */
  async subscribeToPlanWithPayment(
    userId: string,
    planId: string,
    ipAddress: string,
  ) {
    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { id: planId },
    });
    if (!plan) throw new NotFoundException('Plan non trouvé');

    return await this.prisma.$transaction(async (tx) => {
      // 1️⃣ Débiter le wallet de l'utilisateur
      const walletTx = await this.walletService.debitWallet(
        tx,
        userId,
        BigInt(Math.round(plan.price * 100)),
        `SUB_${planId}`,
      );

      // 2️⃣ Créer l'abonnement
      const startDate = new Date();
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + plan.durationMonths);

      const subscription = await tx.subscription.create({
        data: { userId, planId, startDate, endDate, status: 'ACTIVE' },
        include: { plan: true },
      });

      // 3️⃣ Comptabilité interne : journal entries
      await this.ledgerService.recordTransaction(tx, {
        transactionId: walletTx.id,
        walletId: walletTx.sourceWalletId!,
        debitAccountId: ACCOUNT_CODES.USER_WALLET,
        creditAccountId: ACCOUNT_CODES.CENTRAL,
        amountMinor: BigInt(Math.round(plan.price * 100)).toString(),

        description: `Paiement subscription plan ${plan.name}`,
      });

      // 4️⃣ Audit
      await this.auditService.log({
        userId,
        action: AuditAction.CREATE,
        resourceType: AuditResource.SUBSCRIPTION,
        newState: subscription,
        ipAddress,
        comment: `User subscribed to plan ${plan.name} (paid from wallet)`,
        status: AuditStatus.SUCCESS,
      });

      // 5️⃣ Appliquer la promotion
      const promotedPlan = await this.promotionEngine.applyPromotionToItem(
        subscription.plan,
        'SUBSCRIPTION',
      );

      return {
        ...subscription,
        plan: promotedPlan,
        effectiveDailyCeiling:
          Number(subscription.plan.dailyCeiling) +
          (promotedPlan.effectiveValue - subscription.plan.price),
      };
    });
  }

  /**
   * Souscription à un semi-plan (extension de l'abonnement actif)
   */
  async applySemiPlanWithPayment(
    userId: string,
    semiPlanId: string,
    ipAddress: string,
  ) {
    const semiPlan = await this.prisma.semiSubscriptionPlan.findUnique({
      where: { id: semiPlanId },
    });
    if (!semiPlan) throw new NotFoundException('Semi-plan non trouvé');

    const activeSubscription = await this.prisma.subscription.findFirst({
      where: { userId, status: 'ACTIVE', endDate: { gt: new Date() } },
      include: { plan: true },
    });
    if (!activeSubscription)
      throw new BadRequestException('Vous devez avoir un abonnement actif');

    return await this.prisma.$transaction(async (tx) => {
      // 1️⃣ Débiter le wallet
      const walletTx = await this.walletService.debitWallet(
        tx,
        userId,
        BigInt(Math.round(semiPlan.price * 100)),
        `SEMI_${semiPlanId}`,
      );

      // 2️⃣ Créer le semi-abonnement
      const startDate = new Date();
      const endDate = new Date();
      endDate.setHours(endDate.getHours() + semiPlan.durationHours);

      const semiSubscription = await tx.semiSubscription.create({
        data: {
          userId,
          planId: semiPlan.id,
          subscriptionId: activeSubscription.id,
          startDate,
          endDate,
          status: 'ACTIVE',
        },
      });

      // 3️⃣ Comptabilité interne : journal entries
      await this.ledgerService.recordTransaction(tx, {
        transactionId: walletTx.id,
        walletId: walletTx.sourceWalletId!,
        debitAccountId: ACCOUNT_CODES.USER_WALLET,
        creditAccountId: ACCOUNT_CODES.CENTRAL,
        amountMinor: BigInt(Math.round(semiPlan.price * 100)).toString(),
        description: `Paiement semi-plan ${semiPlan.name}`,
      });

      // 4️⃣ Audit
      await this.auditService.log({
        userId,
        action: AuditAction.CREATE,
        resourceType: AuditResource.SEMISUBSCRIPTION,
        newState: semiSubscription,
        ipAddress,
        comment: `User applied semi-plan ${semiPlan.name} (paid from wallet)`,
        status: AuditStatus.SUCCESS,
      });

      // 5️⃣ Appliquer la promotion
      const promotedSemiPlan = await this.promotionEngine.applyPromotionToItem(
        semiPlan,
        'SEMI_SUBSCRIPTION',
      );

      // 6️⃣ Calculer le boost effectif sur dailyCeiling
      const boost =
        promotedSemiPlan.effectiveValue - Number(semiPlan.dailyCeiling);

      return {
        subscription: activeSubscription,
        semiSubscription,
        semiPlan: promotedSemiPlan,
        effectiveDailyCeiling:
          Number(activeSubscription.plan.dailyCeiling) + boost,
      };
    });
  }
}
