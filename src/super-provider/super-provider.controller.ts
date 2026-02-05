import {
  Controller,
  Post,
  Body,
  Param,
  BadRequestException,
  UseGuards,
  Get,
} from '@nestjs/common';
import { SuperProviderService } from './super-provider.service';
import { FundProviderDto } from './dto/fund-provider.dto';
import { RechargeSuperProviderDto } from './dto/recharge-superprovider.dto';
import { GetRequestContext } from 'src/common/decorators/request-context.decorator';
import type { RequestContextData } from 'src/common/decorators/request-context.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { TypeUtilisateur } from '@prisma/client';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';

@ApiTags('SuperProvider')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('super-provider')
export class SuperProviderController {
  constructor(private readonly superProviderService: SuperProviderService) {}

  @Roles(TypeUtilisateur.superprovider)
  @Get('balance')
  @ApiOperation({ summary: 'Récupérer le solde du SuperProvider connecté' })
  @ApiResponse({ status: 200, description: 'Solde retourné avec succès.' })
  async getBalance(@GetRequestContext() ctx: RequestContextData) {
    return this.superProviderService.getSuperProviderBalance(ctx.userId);
  }

  @Roles(TypeUtilisateur.superprovider)
  @Post(':superProviderId/fund')
  @ApiOperation({
    summary: 'Approvisionner un Provider depuis un SuperProvider',
  })
  @ApiParam({
    name: 'superProviderId',
    description: 'UUID du SuperProvider opérateur',
  })
  @ApiResponse({
    status: 201,
    description: 'Provider approvisionné avec succès.',
  })
  async fundProvider(
    @GetRequestContext() ctx: RequestContextData,
    @Param('superProviderId') superProviderId: string,
    @Body() dto: FundProviderDto,
  ) {
    if (ctx.userId !== superProviderId) {
      throw new BadRequestException('Operator must be the SuperProvider owner');
    }

    return this.superProviderService.fundProvider(
      superProviderId,
      dto,
      ctx.userId,
      ctx.ipAddress,
    );
  }

  @Roles(TypeUtilisateur.superadmin)
  @Post(':superProviderId/recharge')
  @ApiOperation({
    summary: 'Recharger un SuperProvider (opération par un SuperAdmin)',
  })
  @ApiParam({
    name: 'superProviderId',
    description: 'UUID du SuperProvider à recharger',
  })
  @ApiResponse({
    status: 201,
    description: 'SuperProvider rechargé avec succès.',
  })
  async rechargeSuperProvider(
    @GetRequestContext() ctx: RequestContextData,
    @Param('superProviderId') superProviderId: string,
    @Body() dto: RechargeSuperProviderDto,
  ) {
    return this.superProviderService.rechargeSuperProvider(
      superProviderId,
      dto,
      ctx.userId,
    );
  }
}
