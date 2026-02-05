import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { RolesService } from './roles.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { CreateRoleDto } from './dto/roleDto/create-role.dto';
import { UpdateRoleDto } from './dto/roleDto/update-role.dto';
import { Permissions } from './decorators/permissions.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { TypeUtilisateur } from '@prisma/client';

@Controller('roles')
@UseGuards(JwtAuthGuard, PermissionsGuard, RolesGuard)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @Permissions('role.read')
  @Roles(TypeUtilisateur.superadmin)
  async listRoles() {
    return this.rolesService.getRoles();
  }

  @Get(':id')
  @Permissions('role.read')
  @Roles(TypeUtilisateur.superadmin)
  async getRole(@Param('id') id: string) {
    return this.rolesService.getRoleById(id);
  }

  @Post()
  @Permissions('role.create')
  @Roles(TypeUtilisateur.superadmin)
  async createRole(@Body() dto: CreateRoleDto) {
    return this.rolesService.createRole(dto);
  }

  @Patch(':id')
  @Permissions('role.update')
  @Roles(TypeUtilisateur.superadmin)
  async updateRole(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.rolesService.updateRole(id, dto);
  }

  @Delete(':id')
  @Permissions('role.delete')
  @Roles(TypeUtilisateur.superadmin)
  async deleteRole(@Param('id') id: string) {
    return this.rolesService.deleteRole(id);
  }
}
