import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePromotionDto } from './dto/create-promotion.dto';
import { UpdatePromotionDto } from './dto/update-promotion.dto';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../audit/audit.constants';
import { AuditResource } from '../audit/audit.resources';
import { AuditStatus } from '@prisma/client';

@Injectable()
export class PromotionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreatePromotionDto, userId: string, ipAddress: string) {
    try {
      // Vérification du plan cible
      if (dto.targetType === 'SUBSCRIPTION') {
        const plan = await this.prisma.subscriptionPlan.findUnique({
          where: { id: dto.targetId },
        });
        if (!plan) {
          throw new NotFoundException(
            `SubscriptionPlan with id ${dto.targetId} not found`,
          );
        }

        // Vérifier s'il existe déjà une promotion pour ce plan
        const existingPromo = await this.prisma.promotion.findFirst({
          where: {
            targetType: 'SUBSCRIPTION',
            targetId: dto.targetId,
          },
        });
        if (existingPromo) {
          throw new ConflictException(
            `A promotion already exists for this subscription plan.`,
          );
        }
      } else if (dto.targetType === 'SEMI_SUBSCRIPTION') {
        const semiPlan = await this.prisma.semiSubscriptionPlan.findUnique({
          where: { id: dto.targetId },
        });
        if (!semiPlan) {
          throw new NotFoundException(
            `SemiSubscriptionPlan with id ${dto.targetId} not found`,
          );
        }

        // Vérifier s'il existe déjà une promotion pour ce semi-plan
        const existingPromo = await this.prisma.promotion.findFirst({
          where: {
            targetType: 'SEMI_SUBSCRIPTION',
            targetId: dto.targetId,
          },
        });
        if (existingPromo) {
          throw new ConflictException(
            `A promotion already exists for this semi-subscription plan.`,
          );
        }
      }

      // Création de la promotion
      const newPromotion = await this.prisma.promotion.create({ data: dto });

      // Audit log
      await this.auditService.log({
        userId,
        action: AuditAction.CREATE,
        resourceType: AuditResource.PROMOTION,
        newState: newPromotion,
        ipAddress,
        comment: 'Promotion created',
        status: AuditStatus.SUCCESS,
      });

      return newPromotion;
    } catch (error) {
      await this.auditService.log({
        userId,
        action: AuditAction.CREATE,
        resourceType: AuditResource.PROMOTION,
        ipAddress,
        comment: `Error creating promotion: ${error.message}`,
        status: AuditStatus.FAILURE,
      });
      throw error;
    }
  }

  async findAll() {
    return this.prisma.promotion.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const promo = await this.prisma.promotion.findUnique({ where: { id } });
    if (!promo) {
      throw new NotFoundException(`Promotion with id ${id} not found`);
    }
    return promo;
  }

  async update(id: string, dto: UpdatePromotionDto, userId: string, ipAddress: string) {
    try {
      const oldPromo = await this.findOne(id);
      const updatedPromo = await this.prisma.promotion.update({
        where: { id },
        data: dto,
      });

      await this.auditService.log({
        userId,
        action: AuditAction.UPDATE,
        resourceType: AuditResource.PROMOTION,
        oldState: oldPromo,
        newState: updatedPromo,
        ipAddress,
        comment: 'Promotion updated',
        status: AuditStatus.SUCCESS,
      });

      return updatedPromo;
    } catch (error) {
      await this.auditService.log({
        userId,
        action: AuditAction.UPDATE,
        resourceType: AuditResource.PROMOTION,
        ipAddress,
        comment: `Error updating promotion: ${error.message}`,
        status: AuditStatus.FAILURE,
      });
      throw error;
    }
  }

  async remove(id: string, userId: string, ipAddress: string) {
    try {
      const promo = await this.findOne(id);
      const deletedPromo = await this.prisma.promotion.delete({ where: { id } });

      await this.auditService.log({
        userId,
        action: AuditAction.DELETE,
        resourceType: AuditResource.PROMOTION,
        oldState: promo,
        ipAddress,
        comment: 'Promotion deleted',
        status: AuditStatus.SUCCESS,
      });

      return deletedPromo;
    } catch (error) {
      await this.auditService.log({
        userId,
        action: AuditAction.DELETE,
        resourceType: AuditResource.PROMOTION,
        ipAddress,
        comment: `Error deleting promotion: ${error.message}`,
        status: AuditStatus.FAILURE,
      });
      throw error;
    }
  }

  async activate(id: string, userId: string, ipAddress: string) {
    try {
      const promo = await this.findOne(id);

      if (promo.isActive) {
        throw new BadRequestException(`Promotion "${promo.name}" is already active`);
      }

      const activatedPromo = await this.prisma.promotion.update({
        where: { id },
        data: { isActive: true },
      });

      await this.auditService.log({
        userId,
        action: AuditAction.ACTIVATE,
        resourceType: AuditResource.PROMOTION,
        oldState: promo,
        newState: activatedPromo,
        ipAddress,
        comment: 'Promotion activated',
        status: AuditStatus.SUCCESS,
      });

      return activatedPromo;
    } catch (error) {
      await this.auditService.log({
        userId,
        action: AuditAction.ACTIVATE,
        resourceType: AuditResource.PROMOTION,
        ipAddress,
        comment: `Error activating promotion: ${error.message}`,
        status: AuditStatus.FAILURE,
      });
      throw error;
    }
  }

  async deactivate(id: string, userId: string, ipAddress: string) {
    try {
      const promo = await this.findOne(id);

      if (!promo.isActive) {
        throw new BadRequestException(`Promotion "${promo.name}" is already inactive`);
      }

      const deactivatedPromo = await this.prisma.promotion.update({
        where: { id },
        data: { isActive: false },
      });

      await this.auditService.log({
        userId,
        action: AuditAction.DEACTIVATE,
        resourceType: AuditResource.PROMOTION,
        oldState: promo,
        newState: deactivatedPromo,
        ipAddress,
        comment: 'Promotion deactivated',
        status: AuditStatus.SUCCESS,
      });

      return deactivatedPromo;
    } catch (error) {
      await this.auditService.log({
        userId,
        action: AuditAction.DEACTIVATE,
        resourceType: AuditResource.PROMOTION,
        ipAddress,
        comment: `Error deactivating promotion: ${error.message}`,
        status: AuditStatus.FAILURE,
      });
      throw error;
    }
  }
}
