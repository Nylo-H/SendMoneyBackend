import {
  Body,
  Post,
  Get,
  Param,
  Patch,
  Delete,
  Controller,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { SemiSubsriptionPlanService } from './semi-subsription-plan.service';
import { CreateSemiSubscriptionPlanDto } from './dto/create-semi-subscription-plan.dto';
import { UpdateSemiSubscriptionPlanDto } from './dto/update-semi-subscription-plan.dto';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Permissions } from '../common/rbac/decorators/permissions.decorator';
import { TypeUtilisateur } from '@prisma/client';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { GetRequestContext } from 'src/common/decorators/request-context.decorator';
import type { RequestContextData } from 'src/common/decorators/request-context.decorator';

@ApiTags('Semi-Subscription Plans')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('semi-subscription-plan')
export class SemiSubsriptionPlanController {
  constructor(private readonly service: SemiSubsriptionPlanService) {}

  @Post()
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('semi-subscription.create')
  @ApiOperation({ summary: 'Créer un plan semi-abonnement' })
  @ApiResponse({ status: 201, description: 'Plan créé avec succès.' })
  create(
    @Body() dto: CreateSemiSubscriptionPlanDto,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.service.create(dto, context.userId, context.ipAddress);
  }

  @Patch(':id')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('semi-subscription.update')
  @ApiOperation({ summary: 'Mettre à jour un plan semi-abonnement' })
  @ApiParam({ name: 'id', description: 'UUID du plan à modifier' })
  @ApiResponse({ status: 200, description: 'Plan mis à jour avec succès.' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateSemiSubscriptionPlanDto,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.service.update(id, dto, context.userId, context.ipAddress);
  }

  @Delete(':id')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('semi-subscription.delete')
  @ApiOperation({ summary: 'Supprimer un plan semi-abonnement' })
  @ApiParam({ name: 'id', description: 'UUID du plan à supprimer' })
  @ApiResponse({ status: 200, description: 'Plan supprimé avec succès.' })
  remove(
    @Param('id') id: string,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.service.remove(id, context.userId, context.ipAddress);
  }

  @Patch(':id/activate')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('semi-subscription.activate')
  @ApiOperation({ summary: 'Activer un plan semi-abonnement' })
  @ApiParam({ name: 'id', description: 'UUID du plan à activer' })
  @ApiResponse({ status: 200, description: 'Plan activé avec succès.' })
  activate(
    @Param('id') id: string,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.service.activate(id, context.userId, context.ipAddress);
  }

  @Patch(':id/deactivate')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('semi-subscription.deactivate')
  @ApiOperation({ summary: 'Désactiver un plan semi-abonnement' })
  @ApiParam({ name: 'id', description: 'UUID du plan à désactiver' })
  @ApiResponse({ status: 200, description: 'Plan désactivé avec succès.' })
  deactivate(
    @Param('id') id: string,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.service.deactivate(id, context.userId, context.ipAddress);
  }
}
