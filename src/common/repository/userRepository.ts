import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { User } from '@prisma/client';
import { BaseRepository } from 'src/utils/repository/base.repository';

@Injectable()
export class UserRepository extends BaseRepository {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /**
   * Récupère un utilisateur par son ID
   */
  async getUserById(userId: string, tx?: any): Promise<User> {
    return this.getOrThrow<User>('user', { id: userId }, 'User', tx);
  }

  /**
   * Vérifie si un utilisateur existe
   */
  async userExists(userId: string, tx?: any): Promise<boolean> {
    return this.exists('user', { id: userId }, tx);
  }
}
