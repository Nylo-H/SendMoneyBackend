import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ValidationStatus } from '@prisma/client';
import { AuditAction } from '../audit/audit.constants';
import { AuditStatus } from '@prisma/client';
import { AuditResource } from '../audit/audit.resources';
import { SubmitKycDto } from './dto/submit-kyc.dto';

// ✅ Enum local pour les statuts validables (APPROVED ou REJECTED)
export enum KycValidatableStatus {
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  true = 'true',
}

@Injectable()
export class KycService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Soumettre ou mettre à jour les fichiers KYC d'un utilisateur
   */
  async submitKyc(userId: string, files: SubmitKycDto, auditIp?: string) {
    const ip = auditIp ?? 'unknown';

    try {
      // Construction des chemins des fichiers uploadés
      const idCardFrontPath = `/uploads/${files.idCardFront[0].filename}`;
      const idCardBackPath = `/uploads/${files.idCardBack[0].filename}`;
      const userPhotoPath = `/uploads/${files.userPhoto[0].filename}`;
      const selfieWithIdCardPath = `/uploads/${files.selfieWithIdCard[0].filename}`;

      // Upsert du KYC
      const kycRecord = await this.prisma.kycClient.upsert({
        where: { userId },
        update: {
          idCardFront: idCardFrontPath,
          idCardBack: idCardBackPath,
          userPhoto: userPhotoPath,
          selfieWithIdCard: selfieWithIdCardPath,
          validationStatus: ValidationStatus.PENDING,
        },
        create: {
          userId,
          idCardFront: idCardFrontPath,
          idCardBack: idCardBackPath,
          userPhoto: userPhotoPath,
          selfieWithIdCard: selfieWithIdCardPath,
          validationStatus: ValidationStatus.PENDING,
        },
      });

      // Forcer isKycVerified à false lors de la soumission
      await this.prisma.user.update({
        where: { id: userId },
        data: { isKycVerified: false },
      });

      // Audit log
      await this.prisma.auditLog.create({
        data: {
          userId,
          action: AuditAction.KYC_SUBMISSION,
          resourceType: AuditResource.USER,
          status: AuditStatus.PENDING,
          comment: 'Utilisateur a soumis ses documents KYC',
          ipAddress: ip,
          createdAt: new Date(),
        },
      });

      return {
        message: 'KYC soumise avec succès',
        validationStatus: kycRecord.validationStatus,
        files: {
          idCardFront: kycRecord.idCardFront,
          idCardBack: kycRecord.idCardBack,
          userPhoto: kycRecord.userPhoto,
          selfieWithIdCard: kycRecord.selfieWithIdCard,
        },
      };
    } catch (error: any) {
      console.error('Erreur lors de la soumission KYC:', error);

      // Audit log en cas d'erreur
      try {
        await this.prisma.auditLog.create({
          data: {
            userId,
            action: AuditAction.KYC_SUBMISSION,
            resourceType: AuditResource.USER,
            status: AuditStatus.FAILURE,
            comment: `Erreur lors de la soumission KYC: ${error.message}`,
            ipAddress: ip,
            createdAt: new Date(),
          },
        });
      } catch (auditError) {
        console.error('Erreur lors de la création de l’audit log KYC:', auditError);
      }

      throw new InternalServerErrorException('Erreur lors de la soumission KYC.');
    }
  }

  /**
   * Valider ou rejeter la KYC d'un utilisateur
   */
  async validateKyc(
    userId: string,
    status: KycValidatableStatus,
    adminId: string,
    auditIp?: string,
  ) {
    const ip = auditIp ?? 'unknown';

    const kyc = await this.prisma.kycClient.findUnique({ where: { userId } });
    if (!kyc) {
      throw new NotFoundException('Aucune KYC trouvée pour cet utilisateur.');
    }

    try {
      // Mise à jour du statut KYC
      await this.prisma.kycClient.update({
        where: { userId },
        data: { validationStatus: status as ValidationStatus },
      });

      // Mise à jour de isKycVerified
      await this.prisma.user.update({
        where: { id: userId },
        data: { isKycVerified: status === KycValidatableStatus.APPROVED },
      });

      // Mapping vers AuditStatus
      const auditStatus: AuditStatus =
        status === KycValidatableStatus.APPROVED ? AuditStatus.SUCCESS : AuditStatus.FAILURE;

      // Audit log
      await this.prisma.auditLog.create({
        data: {
          userId: adminId,
          action:
            status === KycValidatableStatus.APPROVED
              ? AuditAction.KYC_APPROVED
              : AuditAction.KYC_REJECTED,
          resourceType: AuditResource.USER,
          status: auditStatus,
          comment:
            status === KycValidatableStatus.APPROVED
              ? 'KYC approuvée par un administrateur'
              : 'KYC rejetée par un administrateur',
          ipAddress: ip,
          createdAt: new Date(),
        },
      });

      return {
        message:
          status === KycValidatableStatus.APPROVED
            ? 'KYC approuvée avec succès.'
            : 'KYC rejetée avec succès.',
        status,
      };
    } catch (error) {
      console.error('Erreur lors de la validation KYC:', error);
      throw new InternalServerErrorException('Erreur lors de la validation KYC.');
    }
  }
}
