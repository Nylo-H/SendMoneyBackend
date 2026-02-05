import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PromotionEngineService } from '../promotions/promotion-engine.service';
import { CreateSemiSubscriptionPlanDto } from './dto/create-semi-subscription-plan.dto';
import { UpdateSemiSubscriptionPlanDto } from './dto/update-semi-subscription-plan.dto';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../audit/audit.constants';
import { AuditResource } from '../audit/audit.resources';
import { AuditStatus } from '@prisma/client';

@Injectable()
export class SemiSubsriptionPlanService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly promotionEngine: PromotionEngineService,
    private readonly auditService: AuditService,
  ) {}
  async create(
    dto: CreateSemiSubscriptionPlanDto,
    userId: string,
    ipAddress: string,
  ) {
    try {
      // Vérifier si un plan existe déjà par le nom
      const existingPlan = await this.prisma.semiSubscriptionPlan.findFirst({
        where: { name: dto.name },
      });

      if (existingPlan) {
        // Audit log pour échec de création
        await this.auditService.log({
          userId,
          action: AuditAction.CREATE,
          resourceType: AuditResource.SEMISUBSCRIPTION,
          ipAddress,
          comment: `Échec création : un plan avec le nom "${dto.name}" existe déjà`,
          status: AuditStatus.FAILURE,
        });

        throw new Error('Un plan avec ce nom existe déjà');
      }

      // Création du plan
      const newPlan = await this.prisma.semiSubscriptionPlan.create({
        data: dto,
      });

      // Audit log succès
      await this.auditService.log({
        userId,
        action: AuditAction.CREATE,
        resourceType: AuditResource.SEMISUBSCRIPTION,
        newState: newPlan,
        ipAddress,
        comment: 'Semi subscription plan created',
        status: AuditStatus.SUCCESS,
      });

      return newPlan;
    } catch (error) {
      // Audit log en cas d'erreur inattenduee
      await this.auditService.log({
        userId,
        action: AuditAction.CREATE,
        resourceType: AuditResource.SEMISUBSCRIPTION,
        ipAddress,
        comment: `Error creating semi subscription plan: ${error.message}`,
        status: AuditStatus.FAILURE,
      });
      throw error;
    }
  }

  async findAll(userId: string, ipAddress: string) {
  try {
    const plans = await this.prisma.semiSubscriptionPlan.findMany({
      orderBy: { createdAt: 'desc' },
    });

    const plansWithPromotions = this.promotionEngine.applyPromotions(plans, 'SEMI_SUBSCRIPTION');

    // Audit log succès
    await this.auditService.log({
      userId,
      action: AuditAction.READ,
      resourceType: AuditResource.SEMISUBSCRIPTION,
      newState: plansWithPromotions,
      ipAddress,
      comment: 'Consultation de tous les semi subscription plans',
      status: AuditStatus.SUCCESS,
    });

    return plansWithPromotions;
  } catch (error) {
    // Audit log en cas d'erreur
    await this.auditService.log({
      userId,
      action: AuditAction.READ,
      resourceType: AuditResource.SEMISUBSCRIPTION,
      ipAddress,
      comment: `Erreur lors de la récupération des semi subscription plans : ${error.message}`,
      status: AuditStatus.FAILURE,
    });
    throw error;
  }
}


  async findOne(id: string) {
    const plan = await this.prisma.semiSubscriptionPlan.findUnique({
      where: { id },
    });
    if (!plan) {
      throw new NotFoundException(`Semi subscription plan ${id} not found`);
    }
    return this.promotionEngine.applyPromotionToItem(plan, 'SEMI_SUBSCRIPTION');
  }

  async update(
    id: string,
    dto: UpdateSemiSubscriptionPlanDto,
    userId: string,
    ipAddress: string,
  ) {
    try {
      const oldPlan = await this.findOne(id);
      const updatedPlan = await this.prisma.semiSubscriptionPlan.update({
        where: { id },
        data: dto,
      });

      await this.auditService.log({
        userId,
        action: AuditAction.UPDATE,
        resourceType: AuditResource.SEMISUBSCRIPTION,
        oldState: oldPlan,
        newState: updatedPlan,
        ipAddress,
        comment: 'Semi subscription plan updated',
        status: AuditStatus.SUCCESS,
      });

      return updatedPlan;
    } catch (error) {
      await this.auditService.log({
        userId,
        action: AuditAction.UPDATE,
        resourceType: AuditResource.SEMISUBSCRIPTION,
        ipAddress,
        comment: `Erreur lors de la mise à jour du semi subscription plan: ${error.message}`,
        status: AuditStatus.FAILURE,
      });
      throw error;
    }
  }

  async remove(id: string, userId: string, ipAddress: string) {
    try {
      const plan = await this.findOne(id);
      const deletedPlan = await this.prisma.semiSubscriptionPlan.delete({
        where: { id },
      });

      await this.auditService.log({
        userId,
        action: AuditAction.DELETE,
        resourceType: AuditResource.SEMISUBSCRIPTION,
        oldState: plan,
        ipAddress,
        comment: 'Semi subscription plan deleted',
        status: AuditStatus.SUCCESS,
      });

      return deletedPlan;
    } catch (error) {
      await this.auditService.log({
        userId,
        action: AuditAction.DELETE,
        resourceType: AuditResource.SEMISUBSCRIPTION,
        ipAddress,
        comment: `Error deleting semi subscription plan: ${error.message}`,
        status: AuditStatus.FAILURE,
      });
      throw error;
    }
  }

  async activate(id: string, userId: string, ipAddress: string) {
    try {
      const plan = await this.findOne(id);

      if (plan.isActive) {
        throw new BadRequestException(
          `Semi subscription plan "${plan.name}" is already active`,
        );
      }

      const activatedPlan = await this.prisma.semiSubscriptionPlan.update({
        where: { id },
        data: { isActive: true },
      });

      await this.auditService.log({
        userId,
        action: AuditAction.ACTIVATE,
        resourceType: AuditResource.SEMISUBSCRIPTION,
        oldState: plan,
        newState: activatedPlan,
        ipAddress,
        comment: 'Semi subscription plan activated',
        status: AuditStatus.SUCCESS,
      });

      return activatedPlan;
    } catch (error) {
      await this.auditService.log({
        userId,
        action: AuditAction.ACTIVATE,
        resourceType: AuditResource.SEMISUBSCRIPTION,
        ipAddress,
        comment: `Error activating semi subscription plan: ${error.message}`,
        status: AuditStatus.FAILURE,
      });
      throw error;
    }
  }

  async deactivate(id: string, userId: string, ipAddress: string) {
    try {
      const plan = await this.findOne(id);

      if (!plan.isActive) {
        throw new BadRequestException(
          `Semi subscription plan "${plan.name}" is already inactive`,
        );
      }

      const deactivatedPlan = await this.prisma.semiSubscriptionPlan.update({
        where: { id },
        data: { isActive: false },
      });

      await this.auditService.log({
        userId,
        action: AuditAction.DEACTIVATE,
        resourceType: AuditResource.SEMISUBSCRIPTION,
        oldState: plan,
        newState: deactivatedPlan,
        ipAddress,
        comment: 'Semi subscription plan deactivated',
        status: AuditStatus.SUCCESS,
      });

      return deactivatedPlan;
    } catch (error) {
      await this.auditService.log({
        userId,
        action: AuditAction.DEACTIVATE,
        resourceType: AuditResource.SEMISUBSCRIPTION,
        ipAddress,
        comment: `Error deactivating semi subscription plan: ${error.message}`,
        status: AuditStatus.FAILURE,
      });
      throw error;
    }
  }
}
