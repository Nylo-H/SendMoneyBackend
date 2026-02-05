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
import { SubscriptionPlansService } from './subscription-plan.service';
import { CreateSubscriptionPlanDto } from './dto/create-subsciption-plan.dto';
import { UpdateSubscriptionPlanDto } from './dto/update-subscription-plan.dto';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Permissions } from '../common/rbac/decorators/permissions.decorator';
import { TypeUtilisateur } from '@prisma/client';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { GetRequestContext } from 'src/common/decorators/request-context.decorator';
import type { RequestContextData } from 'src/common/decorators/request-context.decorator';
import { ApiTags, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';

@ApiTags('Subscription Plans')
@ApiBearerAuth()
@ApiResponse({ status: 200, description: 'Success' })
@ApiResponse({ status: 403, description: 'Forbidden' })
@ApiResponse({ status: 404, description: 'Not Found' })
@ApiResponse({ status: 500, description: 'Internal Server Error' })
@Controller('subscription-plan')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SubscriptionPlanController {
  constructor(private readonly subscriptionPlanService: SubscriptionPlansService) {}

  @Post()
  @Roles(TypeUtilisateur.superadmin)
  @Permissions('subscription.create')
  create(
    @Body() dto: CreateSubscriptionPlanDto,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.subscriptionPlanService.create(dto, context.userId, context.ipAddress);
  }

  @Get()
  @Roles(TypeUtilisateur.superadmin)
  @Permissions('subscription.read')
  findAll() {
    return this.subscriptionPlanService.findAll();
  }

  @Get(':id')
  @Roles(TypeUtilisateur.superadmin)
  @Permissions('subscription.read')
  findOne(@Param('id') id: string) {
    return this.subscriptionPlanService.findOne(id);
  }

  @Patch(':id')
  @Roles(TypeUtilisateur.superadmin)
  @Permissions('subscription.update')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateSubscriptionPlanDto,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.subscriptionPlanService.update(id, dto, context.userId, context.ipAddress);
  }

  @Delete(':id')
  @Roles(TypeUtilisateur.superadmin)
  @Permissions('subscription.delete')
  remove(
    @Param('id') id: string,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.subscriptionPlanService.remove(id, context.userId, context.ipAddress);
  }

  @Patch(':id/activate')
  @Roles(TypeUtilisateur.superadmin)
  @Permissions('subscription.activate')
  activate(
    @Param('id') id: string,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.subscriptionPlanService.activate(id, context.userId, context.ipAddress);
  }

  @Patch(':id/deactivate')
  @Roles(TypeUtilisateur.superadmin)
  @Permissions('subscription.deactivate')
  deactivate(
    @Param('id') id: string,
    @GetRequestContext() context: RequestContextData,
  ) {
    return this.subscriptionPlanService.deactivate(id, context.userId, context.ipAddress);
  }
}
