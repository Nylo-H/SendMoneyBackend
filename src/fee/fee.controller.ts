import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Req,
  UseGuards,
  Param,
} from '@nestjs/common';
import { FeeService } from './fee.service';
import { FeeDto } from './dto/fee.dto';
import { RequestContextService } from 'src/utils/request-context.service';
import * as jwtAuthGuard from 'src/auth/guards/jwt-auth.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { TypeUtilisateur } from '@prisma/client';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';

@ApiTags('Fees')
@ApiBearerAuth()
@UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
@Controller('fee')
export class FeeController {
  constructor(
    private readonly feeService: FeeService,
    private readonly requestContextService: RequestContextService,
  ) {}

  @Post()
  @Roles(TypeUtilisateur.admin)
  @ApiOperation({ summary: 'Créer une règle de frais' })
  @ApiResponse({ status: 201, description: 'Frais créé avec succès.' })
  create(@Body() dto: FeeDto, @Req() req: jwtAuthGuard.RequestWithUser) {
    const operatorUserId = this.requestContextService.getUserId(req);
    return this.feeService.create(dto, operatorUserId);
  }

  @Get('fees')
  @Roles(TypeUtilisateur.admin)
  @ApiOperation({ summary: 'Lister toutes les règles de frais' })
  findAll() {
    return this.feeService.findAll();
  }

  @Get('fees/:id')
  @Roles(TypeUtilisateur.admin)
  @ApiOperation({ summary: 'Récupérer une règle de frais par ID' })
  findOne(@Param('id') id: string) {
    return this.feeService.findOne(id);
  }

  @Patch('fees/:id')
  @Roles(TypeUtilisateur.admin)
  @ApiOperation({ summary: 'Mettre à jour une règle de frais' })
  update(@Param('id') id: string, @Body() dto: FeeDto) {
    return this.feeService.update(id, dto);
  }

  @Delete('fees/:id')
  @Roles(TypeUtilisateur.admin)
  @ApiOperation({ summary: 'Supprimer une règle de frais' })
  remove(@Param('id') id: string) {
    return this.feeService.remove(id);
  }

  @Patch('fees/:id/activate')
  @Roles(TypeUtilisateur.admin)
  @ApiOperation({ summary: 'Activer une règle de frais' })
  activate(@Param('id') id: string) {
    return this.feeService.activate(id);
  }

  @Patch('fees/:id/desactivate')
  @Roles(TypeUtilisateur.admin)
  @ApiOperation({ summary: 'Désactiver une règle de frais' })
  desactivate(@Param('id') id: string) {
    return this.feeService.deactivate(id);
  }

  @Post('fees/calculate')
  @ApiOperation({ summary: 'Calculer les frais pour une opération donnée' })
  calculateFee(@Body() body: { operationType: string; amount: number }) {
    return this.feeService.calculateFee(body.operationType, body.amount);
  }
}