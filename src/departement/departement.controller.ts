import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { DepartementService } from './departement.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Permissions } from '../common/rbac/decorators/permissions.decorator';
import { TypeUtilisateur } from '@prisma/client';
import { GetRequestContext } from 'src/common/decorators/request-context.decorator';
import type { RequestContextData } from 'src/common/decorators/request-context.decorator';

@Controller('departments')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class DepartmentController {
  constructor(private readonly departmentService: DepartementService) {}

  @Post()
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('departement.create')
  create(
    @Body() dto: CreateDepartmentDto,
    @GetRequestContext() context: RequestContextData,
  ) {
    const { userId, ipAddress } = context;
    return this.departmentService.create(dto, userId, ipAddress);
  }

  @Get()
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('departement.read')
  findAll() {
    return this.departmentService.findAll();
  }

  @Get(':id')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('departement.read')
  findOne(@Param('id') id: string) {
    return this.departmentService.findOne(id);
  }

  @Patch(':id')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('departement.update')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDepartmentDto,
    @GetRequestContext() context: RequestContextData,
  ) {
    const { userId, ipAddress } = context;
    return this.departmentService.update(id, dto, userId, ipAddress);
  }

  @Delete(':id')
  @Roles(TypeUtilisateur.superadmin)
  @Permissions('departement.delete')
  remove(
    @Param('id') id: string,
    @GetRequestContext() context: RequestContextData,
  ) {
    const { userId, ipAddress } = context;
    return this.departmentService.remove(id, userId, ipAddress);
  }

  @Patch(':id/activate')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('departement.activate')
  activate(
    @Param('id') id: string,
    @GetRequestContext() context: RequestContextData,
  ) {
    const { userId, ipAddress } = context;
    return this.departmentService.activate(id, userId, ipAddress);
  }

  @Patch(':id/deactivate')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('departement.deactivate')
  deactivate(
    @Param('id') id: string,
    @GetRequestContext() context: RequestContextData,
  ) {
    const { userId, ipAddress } = context;
    return this.departmentService.deactivate(id, userId, ipAddress);
  }
}
