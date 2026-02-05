import { Injectable, Logger, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ALL_PERMISSIONS } from './permissions.constants';
import { PrismaService } from 'src/prisma/prisma.service';
import { Permission } from '@prisma/client';

@Injectable()
export class PermissionsService {
  private readonly logger = new Logger(PermissionsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * 🔄 Synchronise toutes les permissions définies dans le code
   * avec la base de données. (idempotent)
   */
 async syncPermissions() {
  this.logger.log('🔄 Synchronisation des permissions...');
  const createdPermissions: Permission[] = []; // ✅ typé proprement

  for (const perm of ALL_PERMISSIONS) {
    const permission = await this.prisma.permission.upsert({
      where: {
        ressource_action_unique: {
          ressource: perm.resource,
          action: perm.action,
        },
      },
      update: {},
      create: {
        ressource: perm.resource,
        action: perm.action,
      },
    });
    createdPermissions.push(permission);
  }

  this.logger.log(`✅ ${createdPermissions.length} permissions synchronisées.`);
  return createdPermissions;
}

  /**
   * ✅ Vérifie que toutes les permissions spécifiées existent en base.
   */
  async validatePermissionsExist(permissions: string[]): Promise<boolean> {
    if (!permissions?.length) return false;

    const existing = await this.prisma.permission.findMany({
      where: {
        OR: permissions.map((p) => {
          const [ressource, action] = p.split('.');
          return { ressource, action };
        }),
      },
    });

    return existing.length === permissions.length;
  }

  /**
   * 🧩 Attribue une ou plusieurs permissions à un rôle existant.
   */
  async assignPermissionsToRole(roleName: string, permissions: string[]) {
    const role = await this.prisma.role.findUnique({ where: { name: roleName } });
    if (!role) throw new NotFoundException(`Le rôle "${roleName}" n'existe pas.`);

    const perms = await this.prisma.permission.findMany({
      where: {
        OR: permissions.map((p) => {
          const [ressource, action] = p.split('.');
          return { ressource, action };
        }),
      },
    });

    if (perms.length !== permissions.length) {
      throw new ForbiddenException(
        `Certaines permissions n'existent pas. Vérifie la liste fournie.`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      for (const perm of perms) {
        await tx.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: role.id,
              permissionId: perm.id,
            },
          },
          update: {},
          create: {
            roleId: role.id,
            permissionId: perm.id,
          },
        });
      }
    });

    this.logger.log(`✅ ${perms.length} permissions assignées à ${roleName}.`);
    return perms.map((p) => `${p.ressource}.${p.action}`);
  }

  /**
   * 🚫 Révoque une ou plusieurs permissions d’un rôle existant.
   */
  async revokePermissionsFromRole(roleName: string, permissions: string[]) {
    const role = await this.prisma.role.findUnique({ where: { name: roleName } });
    if (!role) throw new NotFoundException(`Le rôle "${roleName}" n'existe pas.`);

    const perms = await this.prisma.permission.findMany({
      where: {
        OR: permissions.map((p) => {
          const [ressource, action] = p.split('.');
          return { ressource, action };
        }),
      },
    });

    await this.prisma.$transaction(async (tx) => {
      for (const perm of perms) {
        await tx.rolePermission.deleteMany({
          where: {
            roleId: role.id,
            permissionId: perm.id,
          },
        });
      }
    });

    this.logger.log(`🚫 ${perms.length} permissions retirées du rôle ${roleName}.`);
  }

  /**
   * 📋 Liste les permissions actuelles d’un rôle.
   */
  async getPermissionsOfRole(roleName: string): Promise<string[]> {
    const role = await this.prisma.role.findUnique({
      where: { name: roleName },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!role) throw new NotFoundException(`Le rôle "${roleName}" n'existe pas.`);

    return role.permissions.map(
      (rp) => `${rp.permission.ressource}.${rp.permission.action}`,
    );
  }
}
