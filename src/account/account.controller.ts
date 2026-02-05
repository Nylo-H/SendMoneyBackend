import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { AccountService } from './account.service';
import { CentralRechargeDto } from './dto/central-recharge.dto';
import * as jwtAuthGuard from 'src/auth/guards/jwt-auth.guard';
import { RequestContextService } from 'src/utils/request-context.service';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { TypeUtilisateur } from '@prisma/client';
import { Roles } from 'src/auth/decorators/roles.decorator';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';

@ApiTags('Account')
@ApiBearerAuth()
@UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
@Controller('account')
export class AccountController {
  constructor(
    private readonly accountService: AccountService,
    private readonly requestContextService: RequestContextService,
  ) {}

  @Roles(TypeUtilisateur.superadmin)
  @Post('recharge')
  @ApiOperation({
    summary: 'Recharger le compte central (SuperAdmin uniquement)',
  })
  @ApiResponse({ status: 201, description: 'Recharge effectuée avec succès.' })
  @ApiResponse({
    status: 400,
    description: 'Erreur de validation ou de traitement.',
  })
  async rechargeCentral(
    @Body() dto: CentralRechargeDto,
    @Req() req: jwtAuthGuard.RequestWithUser,
  ) {
    const operatorUserId = this.requestContextService.getUserId(req);
    const ip = this.requestContextService.getIp(req);
    return this.accountService.rechargeCentral(dto, operatorUserId, ip);
  }
}
