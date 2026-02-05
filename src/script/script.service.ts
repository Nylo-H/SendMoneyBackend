// backend/src/script/script.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { PrismaClient, TypeUtilisateur } from '@prisma/client';
import { CryptoService } from '../crypto/crypto.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class ScriptService {
  private readonly prisma = new PrismaClient();
  private readonly logger = new Logger(ScriptService.name);

  constructor(private readonly cryptoService: CryptoService) {}

  async runScript() {
    this.logger.log('🌱 Lancement du script...');

    try {
      await this.prisma.$transaction(async (tx) => {
        
        // --- Rôles ---
        const roles = [
          'Superadmin',
          'AdminCommercial',
          'AdminFinancier',
          'AgentCommercial',
          'AgentFinancier',
        ];
        const createdRoles: Record<string, any> = {};

        for (const roleName of roles) {
          const role = await tx.role.upsert({
            where: { name: roleName },
            update: {},
            create: { name: roleName },
          });
          createdRoles[roleName] = role;
          this.logger.log(`✅ Rôle créé: ${role.name}`);
        }

        // --- User Superadmin ---
        const user = await tx.user.upsert({
          where: { email: 'christiankakabi@gmail.com' },
          update: {},
          create: {
            email: 'christiankakabi@gmail.com',
            phoneNumber: '+237657282086',
            countryCode: '+237',
            matricule: 'SUPER-001',
            isVerified: true,
            typeUtilisateur: TypeUtilisateur.superadmin,
          },
        });
        this.logger.log(`✅ User Superadmin créé: ${user.email}`);

        const superadmin = await tx.superadmin.upsert({
          where: { userId: user.id },
          update: {},
          create: {
            userId: user.id,
            firstName: 'Christian',
            lastName: 'kakabi',
          },
        });
        this.logger.log(
          `✅ Superadmin enregistré: ${superadmin.firstName} ${superadmin.lastName}`,
        );

        // --- Associer le Superadmin au rôle Superadmin ---
        await tx.userRole.upsert({
          where: {
            userId_roleId: {
              userId: user.id,
              roleId: createdRoles['Superadmin'].id,
            },
          },
          update: {},
          create: {
            userId: user.id,
            roleId: createdRoles['Superadmin'].id,
          },
        });
        this.logger.log('✅ Superadmin associé au rôle Superadmin.');

        // --- Credentials ---
        const defaultPassword = 'tkkc2006';
        const defaultPin = '1234';
        const passwordHash = await bcrypt.hash(defaultPassword, 10);
        const pinHash = await bcrypt.hash(defaultPin, 10);

        await tx.credential.upsert({
          where: { userId: user.id },
          update: {},
          create: {
            userId: user.id,
            passwordHash,
            pinHash,
            lastPasswordChangeAt: new Date(),
            lastPinChangeAt: new Date(),
          },
        });
        this.logger.log(`✅ Credential créé pour le Superadmin.`);

        // --- Wallet ---
        const initialBalance = '0';
        const encryptedBalance = this.cryptoService.encrypt(initialBalance);

        await tx.wallet.upsert({
          where: { userId: user.id },
          update: {},
          create: {
            userId: user.id,
            balance: encryptedBalance,
            currency: 'XAF',
            status: 'active',
          },
        });
        this.logger.log('✅ Wallet créé avec solde crypté.');

        // --- Permissions RBAC ---
        const permissions = [
          { ressource: 'role', action: 'create' },
          { ressource: 'role', action: 'delete' },
          { ressource: 'role', action: 'update' },

          { ressource: 'user', action: 'create' },
          { ressource: 'user', action: 'delete' },
          { ressource: 'user', action: 'update' },
          { ressource: 'user', action: 'read' },

          { ressource: 'subscription', action: 'create' },
          { ressource: 'subscription', action: 'read' },
          { ressource: 'subscription', action: 'update' },
          { ressource: 'subscription', action: 'delete' },
          { ressource: 'subscription', action: 'activate' },
          { ressource: 'subscription', action: 'deactivate' },

          { ressource: 'semi-subscription', action: 'create' },
          { ressource: 'semi-subscription', action: 'read' },
          { ressource: 'semi-subscription', action: 'update' },
          { ressource: 'semi-subscription', action: 'delete' },
          { ressource: 'semi-subscription', action: 'activate' },
          { ressource: 'semi-subscription', action: 'deactivate' },

          { ressource: 'departement', action: 'create' },
          { ressource: 'departement', action: 'read' },
          { ressource: 'departement', action: 'update' },
          { ressource: 'departement', action: 'delete' },
          { ressource: 'departement', action: 'activate' },
          { ressource: 'departement', action: 'deactivate' },

          { ressource: 'promotion', action: 'create' },
          { ressource: 'promotion', action: 'read' },
          { ressource: 'promotion', action: 'update' },
          { ressource: 'promotion', action: 'delete' },
          { ressource: 'promotion', action: 'activate' },
          { ressource: 'promotion', action: 'deactivate' },

          { ressource: 'admin', action: 'create' },
          { ressource: 'admin', action: 'read' },
          { ressource: 'admin', action: 'update' },
          { ressource: 'admin', action: 'delete' },
          { ressource: 'admin', action: 'activate' },
          { ressource: 'admin', action: 'deactivate' },

          { ressource: 'admin', action: 'validatestatusKYC' },

          // 👉 ajoute toutes les autres permissions nécessaires ici
        ];

        const createdPermissions: any[] = [];
        for (const perm of permissions) {
          const permission = await tx.permission.upsert({
            where: {
              ressource_action_unique: {
                ressource: perm.ressource,
                action: perm.action,
              },
            },
            update: {},
            create: perm,
          });
          createdPermissions.push(permission);
          this.logger.log(
            `✅ Permission enregistrée: ${perm.ressource}.${perm.action}`,
          );
        }

        // --- Associer Superadmin à toutes les permissions ---
        for (const permission of createdPermissions) {
          await tx.rolePermission.upsert({
            where: {
              roleId_permissionId: {
                roleId: createdRoles['Superadmin'].id,
                permissionId: permission.id,
              },
            },
            update: {},
            create: {
              roleId: createdRoles['Superadmin'].id,
              permissionId: permission.id,
            },
          });
        }
        this.logger.log(
          '✅ Toutes les permissions ont été attribuées au rôle Superadmin.',
        );

        // --- Associer AdminCommercial aux permissions commerciales ---
        const commercialPermissions = createdPermissions.filter((p) =>
          [
            'subscription.create',
            'subscription.read',
            'subscription.update',
            'subscription.delete',
            'semi-subscription.create',
            'semi-subscription.read',
            'semi-subscription.update',
            'semi-subscription.delete',
          ].includes(`${p.ressource}.${p.action}`),
        );
        for (const permission of commercialPermissions) {
          await tx.rolePermission.upsert({
            where: {
              roleId_permissionId: {
                roleId: createdRoles['AdminCommercial'].id,
                permissionId: permission.id,
              },
            },
            update: {},
            create: {
              roleId: createdRoles['AdminCommercial'].id,
              permissionId: permission.id,
            },
          });
        }
        this.logger.log(
          '✅ Permissions commerciales attribuées à AdminCommercial.',
        );
      });

      this.logger.log('🌱 Seed terminé avec succès ✅');
    } catch (error) {
      this.logger.error('❌ Erreur lors du seed:', error);
    } finally {
      await this.prisma.$disconnect();
    }
  }
}