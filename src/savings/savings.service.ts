import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LedgerService } from 'src/legder-service/legder-service.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { WalletService } from 'src/wallet/wallet.service';
import { CreateSavingDto } from './dto/create-saving.dto';
import { ACCOUNT_CODES } from 'src/legder-service/constants/account.constants';
import { AuditService } from 'src/audit/audit.service';
import { AuditResource } from 'src/audit/audit.resources';
import { AuditAction } from 'src/audit/audit.constants';
import { AuditStatus, Prisma } from '@prisma/client';
import { FeeService } from 'src/fee/fee.service';
import { FeeOperationType } from 'src/fee/fee.operations';

// Service pour gérer les opérations liées à l’épargne
@Injectable()
export class SavingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
    private readonly ledgerService: LedgerService,
    private readonly auditService: AuditService,
    private readonly feeService: FeeService,
  ) {}

  /**
   * Création d'une nouvelle épargne
   * @param dto Données de création contenant userId, goalName, targetAmount, endDate
   * @returns La nouvelle épargne créée
   */
  async createSaving(userId: string, dto: CreateSavingDto) {
    const endDate = new Date(dto.endDate);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);

    if (endDate <= now) {
      throw new BadRequestException(
        'La date de fin doit être postérieure à la date actuelle.',
      );
    }

    try {
      return await this.prisma.saving.create({
        data: {
          userId,
          goalName: dto.goalName,
          targetAmount: dto.targetAmount,
          endDate,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        // 💡 Erreur d’unicité (doublon)
        if (error.code === 'P2002') {
          throw new BadRequestException(
            `Vous avez déjà un objectif "${dto.goalName}" avec la même date de fin (${dto.endDate}).`,
          );
        }
      }

      // 🔸 Autres erreurs : on les renvoie à Nest pour un log propre
      throw error;
    }
  }

  /**
   * Contribution manuelle à une épargne existante
   * Cette méthode exécute une transaction regroupant plusieurs étapes :
   * - vérification de l’épargne,
   * - débit du wallet utilisateur,
   * - mise à jour de l’épargne,
   * - écriture comptable,
   * - audit.
   *
   * @param userId Identifiant de l’utilisateur
   * @param savingId Identifiant de l’épargne
   * @param amountMinor Montant à contribuer (en unités mineures)
   * @param ip Adresse IP de la requête pour log audit
   * @returns L’épargne mise à jour après contribution
   */
  async contribute(
    userId: string,
    savingId: string,
    amountMinor: bigint,
    ip: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      // Recherche de l'épargne
      const saving = await tx.saving.findUnique({ where: { id: savingId } });
      if (!saving) throw new NotFoundException('Épargne non trouvée');

      // Débit du wallet utilisateur
      const txWallet = await this.walletService.debitWallet(
        tx,
        userId,
        amountMinor,
        `SAVING_${savingId}`,
      );

      // Mise à jour du montant et date de la dernière contribution dans l’épargne
      const updated = await tx.saving.update({
        where: { id: savingId },
        data: {
          currentAmount: (
            BigInt(saving.currentAmount) + amountMinor
          ).toString(),
          lastContributionAt: new Date(),
        },
      });

      // Enregistrement de la transaction comptable
      await this.ledgerService.recordTransaction(tx, {
        transactionId: txWallet.id,
        walletId: txWallet.sourceWalletId!,
        debitAccountId: ACCOUNT_CODES.USER_WALLET,
        creditAccountId: ACCOUNT_CODES.CENTRAL,
        amountMinor: amountMinor.toString(),
        description: `Contribution épargne ${saving.goalName}`,
      });

      // Audit de la contribution dans la même transaction
      try {
        await this.auditService.log(
          {
            userId,
            action: AuditAction.SAVINGS_CONTRIBUTIONS,
            resourceType: AuditResource.SAVING,
            oldState: saving,
            newState: updated,
            ipAddress: ip ?? 'unknown',
            comment: `Contribution à l'épargne ${saving.goalName}`,
            status: AuditStatus.SUCCESS,
          },
          tx,
        );
      } catch (err) {
        console.warn('Audit failed for saving contribution:', err);
      }

      return updated;
    });
  }

  /**
   * Retrait anticipé d’une épargne (rupture)
   * Applique une pénalité de 5% si retrait avant la date prévue.
   * Transactionnel, regroupe mise à jour wallet, comptabilité et audit.
   *
   * @param userId Identifiant utilisateur
   * @param savingId Identifiant de l’épargne
   * @param ip Adresse IP pour l'audit
   * @returns Objet contenant le montant net payé et la pénalité éventuelle
   */
  async withdraw(userId: string, savingId: string, ip: string) {
    return this.prisma.$transaction(async (tx) => {
      // Recherche de l'épargne
      const saving = await tx.saving.findUnique({ where: { id: savingId } });
      if (!saving) throw new NotFoundException('Épargne non trouvée');

      const now = new Date();
      const amount = BigInt(saving.currentAmount);

      if (amount <= 0n)
        throw new BadRequestException('Aucun montant disponible');

      let penalty = 0n;

      // Calcul pénalité 5% si retrait avant la date de fin
      if (now < saving.endDate) {
        const feeAmount = await this.feeService.calculateFee(
          FeeOperationType.EARLY_SAVING_WITHDRAWAL,
          Number(amount),
        );

        penalty = BigInt(Math.round(feeAmount));
      }

      const finalPayout = amount - penalty;

      // Crédit du wallet utilisateur avec montant net
      const txWallet = await this.walletService.creditWallet(
        tx,
        userId,
        finalPayout,
        `WITHDRAW_${savingId}`,
      );

      // Écriture comptable du retrait
      await this.ledgerService.recordTransaction(tx, {
        transactionId: txWallet.id,
        walletId: txWallet.destinationWalletId!,
        debitAccountId: ACCOUNT_CODES.CENTRAL,
        creditAccountId: ACCOUNT_CODES.USER_WALLET,
        amountMinor: finalPayout.toString(),
        description: `Retrait épargne ${saving.goalName}`,
      });

      // Comptabiliser la pénalité de frais si applicable
      if (penalty > 0n) {
        await this.ledgerService.recordTransaction(tx, {
          transactionId: txWallet.id,
          walletId: txWallet.destinationWalletId!,
          debitAccountId: ACCOUNT_CODES.CENTRAL,
          creditAccountId: ACCOUNT_CODES.FEES,
          amountMinor: penalty.toString(),
          description: `Frais rupture anticipée épargne ${saving.goalName}`,
        });
      }

      // Mise à jour de l'épargne : marquée comme terminée et remise à zéro du montant
      const updated = await tx.saving.update({
        where: { id: savingId },
        data: {
          isCompleted: true,
          currentAmount: '0',
        },
      });

      // Audit du retrait dans la même transaction
      try {
        await this.auditService.log(
          {
            userId,
            action: AuditAction.SAVINGS_WITHDRAWAL,
            resourceType: AuditResource.SAVING,
            oldState: saving,
            newState: updated,
            ipAddress: ip ?? 'unknown',
            comment: `Retrait de l'épargne ${saving.goalName}`,
            status: AuditStatus.SUCCESS,
          },
          tx,
        );
      } catch (err) {
        console.warn('Audit failed for saving withdrawal:', err);
      }

      // Retourne le montant payé et la pénalité
      return { payout: finalPayout, penalty };
    });
  }
}
