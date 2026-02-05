import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../audit/audit.constants';
import { AuditResource } from '../audit/audit.resources';
import { AuditStatus } from '@prisma/client';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';

@Injectable()
export class DepartementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService, // ✅ Injection AuditService
  ) {}

  async create(dto: CreateDepartmentDto, userId: string, ipAddress: string) {
  try {
    // Vérification si le département existe déjà (par exemple via son nom)
    const existingDept = await this.prisma.department.findUnique({
      where: { name: dto.name },
    });

    if (existingDept) {
      await this.auditService.log({
        userId,
        action: AuditAction.CREATE,
        resourceType: AuditResource.DEPARTMENT,
        status: AuditStatus.FAILURE,
        ipAddress,
        comment: `Échec : le département "${dto.name}" existe déjà.`,
      });

      throw new BadRequestException(`Le département "${dto.name}" existe déjà.`);
    }

    // Création si non existant
    const dept = await this.prisma.department.create({ data: dto });

    await this.auditService.log({
      userId,
      action: AuditAction.CREATE,
      resourceType: AuditResource.DEPARTMENT,
      status: AuditStatus.SUCCESS,
      newState: dept,
      ipAddress,
      comment: 'Création d’un département réussie',
    });

    return dept;
  } catch (error) {
    // Log en cas d'erreur inattendue
    await this.auditService.log({
      userId,
      action: AuditAction.CREATE,
      resourceType: AuditResource.DEPARTMENT,
      status: AuditStatus.FAILURE,
      ipAddress,
      comment: `Erreur lors de la création du département : ${error.message}`,
    });

    throw error; // Relance l'erreur
  }
}



  async findAll() {
    return this.prisma.department.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const dept = await this.prisma.department.findUnique({ where: { id } });
    if (!dept) throw new NotFoundException(`Department ${id} not found`);
    return dept;
  }

  async update(id: string, dto: UpdateDepartmentDto, userId: string, ipAddress: string) {
  try {
    // Vérifier si le département existe avant mise à jour
    const oldDept = await this.prisma.department.findUnique({ where: { id } });

    if (!oldDept) {
      await this.auditService.log({
        userId,
        action: AuditAction.UPDATE,
        resourceType: AuditResource.DEPARTMENT,
        status: AuditStatus.FAILURE,
        ipAddress,
        comment: `Échec : département avec id "${id}" introuvable.`,
      });

      throw new NotFoundException(`Département avec id "${id}" introuvable.`);
    }

    // Vérifier si le nouveau nom est déjà pris (si dto.name est fourni et différent de l’ancien)
    if (dto.name && dto.name !== oldDept.name) {
      const existingDept = await this.prisma.department.findUnique({
        where: { name: dto.name },
      });

      if (existingDept) {
        await this.auditService.log({
          userId,
          action: AuditAction.UPDATE,
          resourceType: AuditResource.DEPARTMENT,
          status: AuditStatus.FAILURE,
          ipAddress,
          comment: `Échec : un département avec le nom "${dto.name}" existe déjà.`,
        });

        throw new BadRequestException(
          `Un département avec le nom "${dto.name}" existe déjà.`,
        );
      }
    }

    // Mise à jour
    const updatedDept = await this.prisma.department.update({
      where: { id },
      data: dto,
    });

    // Log succès
    await this.auditService.log({
      userId,
      action: AuditAction.UPDATE,
      resourceType: AuditResource.DEPARTMENT,
      status: AuditStatus.SUCCESS,
      oldState: oldDept,
      newState: updatedDept,
      ipAddress,
      comment: 'Mise à jour d’un département réussie',
    });

    return updatedDept;
  } catch (error) {
    // Log en cas d’erreur inattendue
    await this.auditService.log({
      userId,
      action: AuditAction.UPDATE,
      resourceType: AuditResource.DEPARTMENT,
      status: AuditStatus.FAILURE,
      ipAddress,
      comment: `Erreur lors de la mise à jour du département : ${error.message}`,
    });

    throw error;
  }
}


  async remove(id: string, userId: string, ipAddress: string) {
  try {
    // Vérifier si le département existe
    const dept = await this.prisma.department.findUnique({ where: { id } });

    if (!dept) {
      await this.auditService.log({
        userId,
        action: AuditAction.DELETE,
        resourceType: AuditResource.DEPARTMENT,
        status: AuditStatus.FAILURE,
        ipAddress,
        comment: `Échec : département avec id "${id}" introuvable.`,
      });

      throw new NotFoundException(`Département avec id "${id}" introuvable.`);
    }

    // Suppression
    const deletedDept = await this.prisma.department.delete({ where: { id } });

    // Log succès
    await this.auditService.log({
      userId,
      action: AuditAction.DELETE,
      resourceType: AuditResource.DEPARTMENT,
      status: AuditStatus.SUCCESS,
      oldState: dept,
      ipAddress,
      comment: 'Suppression d’un département réussie',
    });

    return deletedDept;
  } catch (error) {
    // Log en cas d’erreur inattendue
    await this.auditService.log({
      userId,
      action: AuditAction.DELETE,
      resourceType: AuditResource.DEPARTMENT,
      status: AuditStatus.FAILURE,
      ipAddress,
      comment: `Erreur lors de la suppression du département : ${error.message}`,
    });

    throw error;
  }
}


 async activate(id: string, userId: string, ipAddress: string) {
  try {
    // Vérifier si le département existe
    const dept = await this.prisma.department.findUnique({ where: { id } });

    if (!dept) {
      await this.auditService.log({
        userId,
        action: AuditAction.ACTIVATE,
        resourceType: AuditResource.DEPARTMENT,
        status: AuditStatus.FAILURE,
        ipAddress,
        comment: `Échec : département avec id "${id}" introuvable.`,
      });

      throw new NotFoundException(`Département avec id "${id}" introuvable.`);
    }

    // Vérifier s’il est déjà actif
    if (dept.isActive) {
      await this.auditService.log({
        userId,
        action: AuditAction.ACTIVATE,
        resourceType: AuditResource.DEPARTMENT,
        status: AuditStatus.FAILURE,
        oldState: dept,
        ipAddress,
        comment: `Échec : le département "${dept.name}" est déjà actif.`,
      });

      throw new BadRequestException(`Le département "${dept.name}" est déjà actif.`);
    }

    // Activer le département
    const updatedDept = await this.prisma.department.update({
      where: { id },
      data: { isActive: true },
    });

    // Log succès
    await this.auditService.log({
      userId,
      action: AuditAction.ACTIVATE,
      resourceType: AuditResource.DEPARTMENT,
      status: AuditStatus.SUCCESS,
      oldState: dept,
      newState: updatedDept,
      ipAddress,
      comment: 'Activation d’un département réussie',
    });

    return updatedDept;
  } catch (error) {
    // Log erreur inattendue
    await this.auditService.log({
      userId,
      action: AuditAction.ACTIVATE,
      resourceType: AuditResource.DEPARTMENT,
      status: AuditStatus.FAILURE,
      ipAddress,
      comment: `Erreur lors de l’activation du département : ${error.message}`,
    });

    throw error;
  }
}


  async deactivate(id: string, userId: string, ipAddress: string) {
  try {
    // Vérifier si le département existe
    const dept = await this.prisma.department.findUnique({ where: { id } });

    if (!dept) {
      await this.auditService.log({
        userId,
        action: AuditAction.DEACTIVATE,
        resourceType: AuditResource.DEPARTMENT,
        status: AuditStatus.FAILURE,
        ipAddress,
        comment: `Échec : département avec id "${id}" introuvable.`,
      });

      throw new NotFoundException(`Département avec id "${id}" introuvable.`);
    }

    // Vérifier s’il est déjà inactif
    if (!dept.isActive) {
      await this.auditService.log({
        userId,
        action: AuditAction.DEACTIVATE,
        resourceType: AuditResource.DEPARTMENT,
        status: AuditStatus.FAILURE,
        oldState: dept,
        ipAddress,
        comment: `Échec : le département "${dept.name}" est déjà inactif.`,
      });

      throw new BadRequestException(`Le département "${dept.name}" est déjà inactif.`);
    }

    // Désactiver le département
    const updatedDept = await this.prisma.department.update({
      where: { id },
      data: { isActive: false },
    });

    // Log succès
    await this.auditService.log({
      userId,
      action: AuditAction.DEACTIVATE,
      resourceType: AuditResource.DEPARTMENT,
      status: AuditStatus.SUCCESS,
      oldState: dept,
      newState: updatedDept,
      ipAddress,
      comment: 'Désactivation d’un département réussie',
    });

    return updatedDept;
  } catch (error) {
    // Log erreur inattendue
    await this.auditService.log({
      userId,
      action: AuditAction.DEACTIVATE,
      resourceType: AuditResource.DEPARTMENT,
      status: AuditStatus.FAILURE,
      ipAddress,
      comment: `Erreur lors de la désactivation du département : ${error.message}`,
    });

    throw error;
  }
}

}
