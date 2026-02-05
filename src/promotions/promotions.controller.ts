import {
  Controller,
  Body,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Permissions } from '../common/rbac/decorators/permissions.decorator';
import { TypeUtilisateur } from '@prisma/client';
import { PromotionsService } from './promotions.service';
import { CreatePromotionDto } from './dto/create-promotion.dto';
import { UpdatePromotionDto } from './dto/update-promotion.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { GetRequestContext } from 'src/common/decorators/request-context.decorator';
import type { RequestContextData } from 'src/common/decorators/request-context.decorator';
import { PermissionsGuard } from 'src/common/rbac/guards/permissions.guard';

@ApiTags('Promotions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Controller('promotions')
export class PromotionsController {
  constructor(private readonly service: PromotionsService) {}

  @Post()
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('promotions.create')
  @ApiOperation({ summary: 'Créer une nouvelle promotion' })
  @ApiResponse({ status: 201, description: 'Promotion créée avec succès.' })
  create(
    @Body() dto: CreatePromotionDto,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.service.create(dto, context.userId, context.ipAddress);
  }

  @Get()
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('promotions.read')
  @ApiOperation({ summary: 'Lister toutes les promotions' })
  @ApiResponse({ status: 200, description: 'Liste des promotions retournée.' })
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('promotions.read')
  @ApiOperation({ summary: 'Récupérer une promotion par ID' })
  @ApiParam({ name: 'id', description: 'UUID de la promotion' })
  @ApiResponse({ status: 200, description: 'Promotion retournée avec succès.' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('promotions.update')
  @ApiOperation({ summary: 'Mettre à jour une promotion existante' })
  @ApiParam({ name: 'id', description: 'UUID de la promotion' })
  @ApiResponse({
    status: 200,
    description: 'Promotion mise à jour avec succès.',
  })
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePromotionDto,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.service.update(id, dto, context.userId, context.ipAddress);
  }

  @Delete(':id')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('promotions.delete')
  @ApiOperation({ summary: 'Supprimer une promotion' })
  @ApiParam({ name: 'id', description: 'UUID de la promotion' })
  @ApiResponse({ status: 200, description: 'Promotion supprimée avec succès.' })
  remove(
    @Param('id') id: string,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.service.remove(id, context.userId, context.ipAddress);
  }

  @Patch(':id/activate')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('promotions.activate')
  @ApiOperation({ summary: 'Activer une promotion' })
  @ApiParam({ name: 'id', description: 'UUID de la promotion' })
  @ApiResponse({ status: 200, description: 'Promotion activée avec succès.' })
  activate(
    @Param('id') id: string,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.service.activate(id, context.userId, context.ipAddress);
  }

  @Patch(':id/deactivate')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('promotions.deactivate')
  @ApiOperation({ summary: 'Désactiver une promotion' })
  @ApiParam({ name: 'id', description: 'UUID de la promotion' })
  @ApiResponse({
    status: 200,
    description: 'Promotion désactivée avec succès.',
  })
  deactivate(
    @Param('id') id: string,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.service.deactivate(id, context.userId, context.ipAddress);
  }
}
