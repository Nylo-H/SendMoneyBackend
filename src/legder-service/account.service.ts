import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { AccountCode } from './constants/account.constants';
import { Prisma } from '@prisma/client';

@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Récupère un compte par son code unique.
   */
  async getAccountByCode(code: AccountCode, tx?: Prisma.TransactionClient) {
    const client = tx ?? this.prisma;

    const account = await client.account.findUnique({
      where: { code },
    });

    if (!account) {
      throw new NotFoundException(`Compte ${code} introuvable`);
    }

    return account;
  }

  /**
   * Met à jour le solde d’un compte (crédit ou débit)
   */
  async updateBalance(
    tx: Prisma.TransactionClient,
    code: AccountCode,
    delta: bigint,
  ): Promise<bigint> {
    const account = await this.getAccountByCode(code, tx);

    const newBalance = account.balance + delta;

    // // Optionnel : éviter que le compte devienne négatif
    // if (newBalance < 0n) {
    //   throw new BadRequestException(
    //     `Solde insuffisant pour le compte ${code} (balance actuelle: ${account.balance})`,
    //   );
    // }

    await tx.account.update({
      where: { code },
      data: { balance: newBalance },
    });

    return newBalance;
  }

  /**
   * Liste tous les comptes internes avec leur solde.
   */
  async getAllAccounts() {
    return this.prisma.account.findMany({
      orderBy: { name: 'asc' },
      select: { code: true, name: true, type: true, balance: true },
    });
  }
}
