// permissions.controller.ts
import { Controller, Post, Body, UseGuards, Get, Param } from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { TypeUtilisateur } from '@prisma/client';
import { AssignPermissionsDto } from './dto/assign-permissions.dto';
import { RevokePermissionsDto } from './dto/revoke-permissions.dto';

@Controller('permissions')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  //Il faut mettre les permuissions
  @Post('assign')
  async assign(@Body() dto: AssignPermissionsDto) {
    return this.permissionsService.assignPermissionsToRole(
      dto.role,
      dto.permissions,
    );
  }

  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  //Il faut mttre les permissions
  @Post('revoke')
  async revoke(@Body() dto: RevokePermissionsDto) {
    return this.permissionsService.revokePermissionsFromRole(
      dto.role,
      dto.permissions,
    );
  }

  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Get(':role')
  async getPermissions(@Param('role') role: string) {
    return this.permissionsService.getPermissionsOfRole(role);
  }
}
