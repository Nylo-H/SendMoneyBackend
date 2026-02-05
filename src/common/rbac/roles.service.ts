import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateRoleDto } from './dto/roleDto/create-role.dto';
import { UpdateRoleDto } from './dto/roleDto/update-role.dto';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async createRole(dto: CreateRoleDto): Promise<Role> {
    // Les rôles protégés doivent être créés via seed uniquement
    return this.prisma.role.create({
      data: {
        name: dto.name,
        description: dto.description,
      },
    });
  }

  async updateRole(id: string, dto: UpdateRoleDto): Promise<Role> {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) throw new NotFoundException('Rôle introuvable.');
    if (role.isProtected)
      throw new ForbiddenException('Impossible de modifier un rôle protégé.');

    return this.prisma.role.update({
      where: { id },
      data: dto,
    });
  }

  async deleteRole(id: string): Promise<Role> {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) throw new NotFoundException('Rôle introuvable.');
    if (role.isProtected)
      throw new ForbiddenException('Impossible de supprimer un rôle protégé.');

    return this.prisma.role.delete({ where: { id } });
  }

  async getRoles(): Promise<Role[]> {
    return this.prisma.role.findMany({ orderBy: { name: 'asc' } });
  }

  async getRoleById(id: string): Promise<Role> {
    const role = await this.prisma.role.findUnique({ where: { id } });
    if (!role) throw new NotFoundException('Rôle introuvable.');
    return role;
  }
}
