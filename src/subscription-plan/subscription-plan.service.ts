import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PromotionEngineService } from '../promotions/promotion-engine.service';
import { CreateSubscriptionPlanDto } from './dto/create-subsciption-plan.dto';
import { UpdateSubscriptionPlanDto } from './dto/update-subscription-plan.dto';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../audit/audit.constants';
import { AuditResource } from '../audit/audit.resources';
import { AuditStatus } from '@prisma/client';

@Injectable()
export class SubscriptionPlansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly promotionEngine: PromotionEngineService,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateSubscriptionPlanDto, userId: string, ipAddress: string) {
  try {
    // Vérifier si un plan avec le même nom existe déjà
    const existingPlan = await this.prisma.subscriptionPlan.findFirst({
      where: { name: dto.name }, // adapte selon ton modèle
    });

    if (existingPlan) {
      // Audit log échec
      await this.auditService.log({
        userId,
        action: AuditAction.CREATE,
        resourceType: AuditResource.SUBSCRIPTION,
        ipAddress,
        comment: `Échec création : un plan avec le nom "${dto.name}" existe déjà`,
        status: AuditStatus.FAILURE,
      });

      throw new Error(`Un plan avec le nom "${dto.name}" existe déjà`);
    }

    // Création du plan
    const newPlan = await this.prisma.subscriptionPlan.create({ data: dto });

    // Audit log succès
    await this.auditService.log({
      userId,
      action: AuditAction.CREATE,
      resourceType: AuditResource.SUBSCRIPTION,
      newState: newPlan,
      ipAddress,
      comment: 'Subscription plan created',
      status: AuditStatus.SUCCESS,
    });

    return newPlan;
  } catch (error) {
    // Audit log pour toute erreur inattendue
    await this.auditService.log({
      userId,
      action: AuditAction.CREATE,
      resourceType: AuditResource.SUBSCRIPTION,
      ipAddress,
      comment: `Error creating subscription plan: ${error.message}`,
      status: AuditStatus.FAILURE,
    });
    throw error;
  }
}


  async findAll() {
    const plans = await this.prisma.subscriptionPlan.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return this.promotionEngine.applyPromotions(plans, 'SUBSCRIPTION');
  }

  async findOne(id: string) {
    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { id } });
    if (!plan) throw new NotFoundException(`Subscription plan ${id} not found`);
    return this.promotionEngine.applyPromotionToItem(plan, 'SUBSCRIPTION');
  }

  async update(id: string, dto: UpdateSubscriptionPlanDto, userId: string, ipAddress: string) {
    const oldPlan = await this.findOne(id);
    const updatedPlan = await this.prisma.subscriptionPlan.update({ where: { id }, data: dto });
    await this.auditService.log({
      userId,
      action: AuditAction.UPDATE,
      resourceType: AuditResource.SUBSCRIPTION,
      oldState: oldPlan,
      newState: updatedPlan,
      ipAddress,
      comment: 'Subscription plan updated',
      status: AuditStatus.SUCCESS,
    });
    return updatedPlan;
  }

  async remove(id: string, userId: string, ipAddress: string) {
    const oldPlan = await this.findOne(id);
    const deletedPlan = await this.prisma.subscriptionPlan.delete({ where: { id } });
    await this.auditService.log({
      userId,
      action: AuditAction.DELETE,
      resourceType: AuditResource.SUBSCRIPTION,
      oldState: oldPlan,
      ipAddress,
      comment: 'Subscription plan deleted',
      status: AuditStatus.SUCCESS,
    });
    return deletedPlan;
  }

  async activate(id: string, userId: string, ipAddress: string) {
    const oldPlan = await this.findOne(id);
    const activatedPlan = await this.prisma.subscriptionPlan.update({
      where: { id },
      data: { isActive: true },
    });
    await this.auditService.log({
      userId,
      action: AuditAction.ACTIVATE,
      resourceType: AuditResource.SUBSCRIPTION,
      oldState: oldPlan,
      newState: activatedPlan,
      ipAddress,
      comment: 'Subscription plan activated',
      status: AuditStatus.SUCCESS,
    });
    return activatedPlan;
  }

  async deactivate(id: string, userId: string, ipAddress: string) {
    const oldPlan = await this.findOne(id);
    const deactivatedPlan = await this.prisma.subscriptionPlan.update({
      where: { id },
      data: { isActive: false },
    });
    await this.auditService.log({
      userId,
      action: AuditAction.DEACTIVATE,
      resourceType: AuditResource.SUBSCRIPTION,
      oldState: oldPlan,
      newState: deactivatedPlan,
      ipAddress,
      comment: 'Subscription plan deactivated',
      status: AuditStatus.SUCCESS,
    });
    return deactivatedPlan;
  }
}
