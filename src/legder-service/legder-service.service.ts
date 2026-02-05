import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { RecordTransactionDto } from './dto/record-transaction.dto';
import { AccountService } from './account.service';

@Injectable()
export class LedgerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accountService: AccountService,
  ) {}

  /**
   * Enregistre une transaction comptable complète (double entrée)
   */
  async recordTransaction(
    tx: Prisma.TransactionClient,
    dto: RecordTransactionDto,
  ) {
    if (!dto.debitAccountId || !dto.creditAccountId) {
      throw new BadRequestException('Comptes débit et crédit obligatoires');
    }

    const amount = BigInt(dto.amountMinor);
    if (amount <= 0n) throw new BadRequestException('Montant invalide');

    try {
      // Récupération des comptes
      const debitAccount = await this.accountService.getAccountByCode(
        dto.debitAccountId,
        tx,
      );
      const creditAccount = await this.accountService.getAccountByCode(
        dto.creditAccountId,
        tx,
      );

      // Déterminer walletId selon type de transaction
      const walletIdToUse = dto.internalTransaction ? undefined : dto.walletId;
      if (!walletIdToUse && !dto.internalTransaction) {
        throw new BadRequestException(
          'walletId requis pour transaction utilisateur',
        );
      }

      // Journalisation comptable
      const [debitEntry, creditEntry] = await Promise.all([
        tx.journalEntry.create({
          data: {
            walletId: walletIdToUse,
            transactionId: dto.transactionId,
            accountId: debitAccount.id,
            description: dto.description,
            debit: amount,
            credit: null,
          },
        }),
        tx.journalEntry.create({
          data: {
            walletId: walletIdToUse,
            transactionId: dto.transactionId,
            accountId: creditAccount.id,
            description: dto.description,
            debit: null,
            credit: amount,
          },
        }),
      ]);

      // Mise à jour des soldes
      await Promise.all([
        this.accountService.updateBalance(tx, dto.debitAccountId, -amount),
        this.accountService.updateBalance(tx, dto.creditAccountId, amount),
      ]);

      return { debitEntry, creditEntry };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException(
        'Erreur lors de la transaction comptable: ' + error.message,
      );
    }
  }

  /**
   * Liste tous les comptes avec leurs soldes (balance générale)
   */
  async getTrialBalance() {
    try {
      const accounts = await this.accountService.getAllAccounts();

      const totalAssets = accounts
        .filter((a) => a.type === 'ASSET')
        .reduce((acc, cur) => acc + BigInt(cur.balance), 0n);

      const totalLiabilities = accounts
        .filter((a) => ['LIABILITY', 'REVENUE'].includes(a.type))
        .reduce((acc, cur) => acc + BigInt(cur.balance), 0n);

      return {
        accounts: accounts.map((a) => ({
          code: a.code,
          name: a.name,
          type: a.type,
          balance: a.balance.toString(),
        })),
        totals: {
          assets: totalAssets.toString(),
          liabilitiesAndRevenue: totalLiabilities.toString(),
          balanced: totalAssets === totalLiabilities,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Erreur lors de la récupération de la balance: ' + error.message,
      );
    }
  }
}
