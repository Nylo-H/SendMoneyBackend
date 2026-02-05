import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class BaseRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Récupère une entité et lève une exception si introuvable
   */
  async getOrThrow<T>(
    model: keyof PrismaService,
    where: any,
    entityName: string,
    tx?: Prisma.TransactionClient,
  ): Promise<T> {
    const client = tx ?? this.prisma;
    // @ts-ignore accès dynamique
    const entity = await client[model].findUnique({ where });
    if (!entity) throw new NotFoundException(`${entityName} introuvable`);
    return entity as T;
  }

  /**
   * Vérifie l’existence d’une entité
   */
  async exists(
    model: keyof PrismaService,
    where: any,
    tx?: Prisma.TransactionClient,
  ): Promise<boolean> {
    const client = tx ?? this.prisma;
    // @ts-ignore
    const entity = await client[model].findUnique({ where });
    return !!entity;
  }
}
