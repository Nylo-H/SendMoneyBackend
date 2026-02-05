import {
  Controller,
  Post,
  Body,
  Param,
  BadRequestException,
  Req,
  UseGuards,
  Get,
} from '@nestjs/common';
import { ProviderService } from './provider.service';
import { ProviderClientOperationDto } from './dto/provider-client-opertion.dto';
import { TypeUtilisateur } from '@prisma/client';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { RequestContextService } from 'src/utils/request-context.service';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import * as jwtAuthGuard from 'src/auth/guards/jwt-auth.guard';
import * as requestContextDecorator from 'src/common/decorators/request-context.decorator';

@Controller('provider')
@UseGuards(jwtAuthGuard.JwtAuthGuard, RolesGuard)
export class ProviderController {
  constructor(
    private readonly providerService: ProviderService,
    private readonly requestContextService: RequestContextService,
  ) {}

  @Roles(TypeUtilisateur.provider)
  @Post(':providerId/deposit')
  async deposit(
    @Param('providerId') providerId: string,
    @Body() body: ProviderClientOperationDto,
    @Req() req: jwtAuthGuard.RequestWithUser,
  ) {
    const operatorUserId = this.requestContextService.getUserId(req);
    const ip = this.requestContextService.getIp(req);

    if (body.providerId !== providerId)
      throw new BadRequestException(
        'providerId mismatch between path and body',
      );

    return this.providerService.depositClient(operatorUserId, body, ip);
  }

  @Roles(TypeUtilisateur.provider)
  @Post(':providerId/withdrawal')
  async withdrawal(
    @Param('providerId') providerId: string,
    @Body() body: ProviderClientOperationDto,
    @Req() req: jwtAuthGuard.RequestWithUser,
  ) {
    const operatorUserId = this.requestContextService.getUserId(req);
    const ip = this.requestContextService.getIp(req);

    if (body.providerId !== providerId)
      throw new BadRequestException(
        'providerId mismatch between path and body',
      );

    return this.providerService.withdrawClient(operatorUserId, body, ip);
  }

  @Roles(TypeUtilisateur.provider)  
  @Get('balance')
  async getBalance(
    @requestContextDecorator.GetRequestContext()
    ctx: requestContextDecorator.RequestContextData,
  ) {
    return this.providerService.getProviderBalance(ctx.userId);
  }
}
