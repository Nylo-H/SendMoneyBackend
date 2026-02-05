import {
  BadRequestException,
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { FeeDto } from './dto/fee.dto';
import { AuditService } from 'src/audit/audit.service';
import { AuditAction } from 'src/audit/audit.constants';
import { AuditResource } from 'src/audit/audit.resources';
import { AuditStatus } from '@prisma/client';

@Injectable()
export class FeeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    
  ) {}

  async create(dto: FeeDto, userId?: string, ipAddress?: string) {
    try {
      const overlap = await this.prisma.fee.findFirst({
        where: {
          operationType: dto.operationType,
          isActive: true,
          minAmount: { lte: dto.maxAmount ?? Number.MAX_VALUE },
          maxAmount: { gte: dto.minAmount },
        },
      });

      if (overlap) {
        throw new BadRequestException(
          "Une règle existe déjà pour cette plage de montants et ce type d'opération.",
        );
      }

      const fee = await this.prisma.fee.create({
        data: {
          operationType: dto.operationType,
          amountFixe: dto.amountFixe ?? 0,
          percentage: dto.percentage ?? 0,
          minAmount: dto.minAmount,
          maxAmount: dto.maxAmount,
          status: dto.status,
          isActive: dto.isActive ?? true,
        },
      });

      await this.auditService.log({
        userId: userId,
        action: AuditAction.CREATE,
        resourceType: AuditResource.FEE,
        newState: fee,
        ipAddress,
        comment: `Création d'une règle de frais pour ${dto.operationType}`,
        status: AuditStatus.SUCCESS,
      });

      return fee;
    } catch (error) {
      console.error('Error creating fee:', error);
      throw error;
    }
  }

  async findAll() {
    try {
      return await this.prisma.fee.findMany({
        orderBy: [{ operationType: 'asc' }, { minAmount: 'asc' }],
      });
    } catch (error) {
      throw new InternalServerErrorException(
        'Erreur lors de la récupération des règles de frais.',
      );
    }
  }

  async findOne(id: string) {
    try {
      const rule = await this.prisma.fee.findUnique({ where: { id } });
      if (!rule) throw new NotFoundException('Règle non trouvée');
      return rule;
    } catch (error) {
      throw error;
    }
  }

  async update(id: string, dto: FeeDto, userId?: string, ipAddress?: string) {
    try {
      const rule = await this.findOne(id);

      const updated = await this.prisma.fee.update({
        where: { id },
        data: dto,
      });

      await this.auditService.log({
        userId,
        action: AuditAction.UPDATE,
        resourceType: AuditResource.FEE,
        oldState: rule,
        newState: updated,
        ipAddress,
        comment: `Mise à jour de la règle de frais ${rule.operationType}`,
        status: AuditStatus.SUCCESS,
      });

      return updated;
    } catch (error) {
      throw error;
    }
  }

  async deactivate(id: string, userId?: string, ipAddress?: string) {
    try {
      const rule = await this.findOne(id);

      const updated = await this.prisma.fee.update({
        where: { id },
        data: { isActive: false },
      });

      await this.auditService.log({
        userId,
        action: AuditAction.UPDATE,
        resourceType: AuditResource.FEE,
        oldState: rule,
        newState: updated,
        ipAddress,
        comment: `Désactivation de la règle ${rule.operationType}`,
        status: AuditStatus.SUCCESS,
      });

      return updated;
    } catch (error) {
      throw error;
    }
  }

  async activate(id: string, userId?: string, ipAddress?: string) {
    try {
      const rule = await this.findOne(id);

      const updated = await this.prisma.fee.update({
        where: { id },
        data: { isActive: true },
      });

      await this.auditService.log({
        userId,
        action: AuditAction.UPDATE,
        resourceType: AuditResource.FEE,
        oldState: rule,
        newState: updated,
        ipAddress,
        comment: `Activation de la règle ${rule.operationType}`,
        status: AuditStatus.SUCCESS,
      });

      return updated;
    } catch (error) {
      throw error;
    }
  }

  async remove(id: string, userId?: string, ipAddress?: string) {
    try {
      const rule = await this.findOne(id);
      const deleted = await this.prisma.fee.delete({ where: { id } });

      await this.auditService.log({
        userId,
        action: AuditAction.DELETE,
        resourceType: AuditResource.FEE,
        oldState: rule,
        ipAddress,
        comment: `Suppression de la règle ${rule.operationType}`,
        status: AuditStatus.SUCCESS,
      });

      return deleted;
    } catch (error) {
      throw error;
    }
  }

  async calculateFee(operationType: string, amount: number): Promise<number> {
    try {
      const fee = await this.prisma.fee.findFirst({
        where: {
          operationType,
          isActive: true,
          minAmount: { lte: amount },
          OR: [{ maxAmount: null }, { maxAmount: { gte: amount } }],
        },
        orderBy: { minAmount: 'desc' },
      });

      if (!fee) {
        throw new NotFoundException(
          `Aucune règle de frais trouvée pour ${operationType} et ce montant.`,
        );
      }

      const percentageFee = (amount * fee.percentage) / 100;
      return fee.amountFixe + percentageFee;
    } catch (error) {
      throw error;
    }
  }
}
