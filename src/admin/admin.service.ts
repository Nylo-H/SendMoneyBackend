import { Injectable, ConflictException, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../audit/audit.constants';
import { AuditResource } from '../audit/audit.resources';
import { AuditStatus, TypeUtilisateur } from '@prisma/client';
import { CreateAdminDto } from './dto/create-admin.dto';
import * as bcrypt from 'bcrypt';
import { CryptoService } from '../crypto/crypto.service';

@Injectable()
export class AdminsService {
  private readonly logger = new Logger(AdminsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly cryptoService: CryptoService,
  ) {}

  // 🔹 Génération automatique du matricule unique
  private async generateMatricule(): Promise<string> {
    const count = await this.prisma.user.count({
      where: { typeUtilisateur: TypeUtilisateur.admin },
    });
    const nextNumber = count + 1;
    return `ADMIN-${String(nextNumber).padStart(3, '0')}`;
  }

  async createAdmin(dto: CreateAdminDto, userId: string, ipAddress: string) {
    try {
      // 1️⃣ Vérification existence utilisateur
      const existingUser = await this.prisma.user.findFirst({
        where: { OR: [{ email: dto.email }, { phoneNumber: dto.phoneNumber }] },
      });

      if (existingUser) {
        await this.auditService.log({
          userId,
          action: AuditAction.CREATE,
          resourceType: AuditResource.USER,
          status: AuditStatus.FAILURE,
          ipAddress,
          comment: `Échec : utilisateur "${dto.email}" existe déjà.`,
        });
        throw new ConflictException(`Utilisateur "${dto.email}" existe déjà.`);
      }

      // 2️⃣ Vérification département
      if (!dto.departmentId) {
        throw new ConflictException('Le département est obligatoire pour créer un admin.');
      }

      const department = await this.prisma.department.findUnique({ where: { id: dto.departmentId } });
      if (!department) {
        await this.auditService.log({
          userId,
          action: AuditAction.CREATE,
          resourceType: AuditResource.USER,
          status: AuditStatus.FAILURE,
          ipAddress,
          comment: `Échec : département ID "${dto.departmentId}" introuvable.`,
        });
        throw new NotFoundException(`Département ID "${dto.departmentId}" introuvable.`);
      }

      // 3️⃣ Vérification rôle
      const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } });
      if (!role) {
        await this.auditService.log({
          userId,
          action: AuditAction.CREATE,
          resourceType: AuditResource.USER,
          status: AuditStatus.FAILURE,
          ipAddress,
          comment: `Échec : rôle ID "${dto.roleId}" introuvable.`,
        });
        throw new NotFoundException(`Rôle ID "${dto.roleId}" introuvable.`);
      }

      // 4️⃣ Transaction atomique
      const hashedPassword = await bcrypt.hash(dto.password, 10);
      const hashedPin = await this.cryptoService.encrypt(dto.pin);
      const matricule = await this.generateMatricule();

      const newUser = await this.prisma.$transaction(async (tx) => {
        // Création User
        const createdUser = await tx.user.create({
          data: {
            matricule,
            email: dto.email,
            phoneNumber: dto.phoneNumber,
            typeUtilisateur: TypeUtilisateur.admin,
            isVerified: true,
            credentials: {
              create: {
                passwordHash: hashedPassword,
                pinHash: hashedPin,
                lastPasswordChangeAt: new Date(),
              },
            },
          },
        });

        // Création Admin lié au user
        const departmentId = dto.departmentId;
        if (!departmentId) {
          throw new ConflictException('Vous devez sélectionner un département pour cet admin.');
        }

        await tx.admin.create({
          data: {
            userId: createdUser.id,
            firstName: dto.firstName,
            lastName: dto.lastName,
            departmentId, // ✅ TypeScript sait que ce n'est plus undefined
          },
        });

        // Affectation du rôle
        await tx.userRole.create({
          data: { userId: createdUser.id, roleId: role.id },
        });

        // Récupérer les permissions héritées via RolePermission si besoin
        const roleWithPermissions = await tx.role.findUnique({
          where: { id: role.id },
          include: { permissions: { include: { permission: true } } },
        });

        // Log succès création admin
        await this.auditService.log({
          userId,
          action: AuditAction.CREATE,
          resourceType: AuditResource.USER,
          status: AuditStatus.SUCCESS,
          newState: { user: createdUser, role: roleWithPermissions },
          ipAddress,
          comment: `Admin "${dto.email}" créé avec rôle "${role.name}"`,
        });

        return createdUser;
      });

      return newUser;
    } catch (error) {
      // Log erreur inattendue
      await this.auditService.log({
        userId,
        action: AuditAction.CREATE,
        resourceType: AuditResource.USER,
        status: AuditStatus.FAILURE,
        ipAddress,
        comment: `Erreur création admin : ${error.message}`,
      });
      throw error;
    }
  }
}
