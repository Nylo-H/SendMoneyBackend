import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { Provider, Prisma } from '@prisma/client';
import { BaseRepository } from 'src/utils/repository/base.repository';

@Injectable()
export class ProviderRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /**
   * Récupère un provider par userId ou lève une exception
   */
  async getProviderByUserIdOrThrow(
    userId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Provider> {
    return this.getOrThrow<Provider>('provider', { userId }, 'Provider', tx);
  }

  /**
   * Vérifie si un provider existe pour un userId
   */
  async providerExists(
    userId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<boolean> {
    return this.exists('provider', { userId }, tx);
  }
}
