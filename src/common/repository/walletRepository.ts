import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { Wallet } from '@prisma/client';
import { BaseRepository } from 'src/utils/repository/base.repository';

@Injectable()
export class WalletRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /**
   * Récupère un wallet par userId ou lève une exception
   */
  async getWalletByUserId(userId: string, tx?: any): Promise<Wallet> {
    return this.getOrThrow<Wallet>('wallet', { userId }, 'Wallet', tx);
  }

  /**
   * Vérifie si un wallet existe pour un user
   */
  async walletExists(userId: string, tx?: any): Promise<boolean> {
    return this.exists('wallet', { userId }, tx);
  }
}
