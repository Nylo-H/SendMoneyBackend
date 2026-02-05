import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { UserSubscriptionService } from './user-subscription.service';
import { UserSubscriptionSemiPlanDto } from './dto/user-subscription-semi-plan.dto';
import { UserSubscriptionPlanDTO } from './dto/user-subscription-plan.dto';
import { GetRequestContext } from 'src/common/decorators/request-context.decorator';
import type { RequestContextData } from 'src/common/decorators/request-context.decorator';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';

@ApiTags('User Subscription')
@ApiBearerAuth()
@Controller('user-subscription')
export class UserSubscriptionController {
  constructor(
    private readonly userSubscriptionService: UserSubscriptionService,
  ) {}

  /**
   * 🔹 Souscription à un plan complet
   * Endpoint : POST /user-subscription/subscribe-plan
   */
  @Post('subscribe-plan')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Souscrire à un plan complet avec paiement' })
  @ApiResponse({ status: 201, description: 'Souscription réussie.' })
  @ApiResponse({
    status: 400,
    description: 'Erreur de validation ou échec du paiement.',
  })
  async subscribeToPlan(
    @GetRequestContext() ctx: RequestContextData,
    @Body() dto: UserSubscriptionPlanDTO,
  ) {
    return this.userSubscriptionService.subscribeToPlanWithPayment(
      ctx.userId,
      dto.subscriptionPlanId,
      ctx.ipAddress,
    );
  }

  /**
   * 🔹 Application d’un semi-plan
   * Endpoint : POST /user-subscription/apply-semi-plan
   */
  @Post('apply-semi-plan')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Appliquer un semi-plan avec paiement' })
  @ApiResponse({ status: 201, description: 'Semi-plan appliqué avec succès.' })
  @ApiResponse({
    status: 400,
    description: 'Erreur de validation ou échec du paiement.',
  })
  async applySemiPlan(
    @GetRequestContext() ctx: RequestContextData,
    @Body() dto: UserSubscriptionSemiPlanDto,
  ) {
    return this.userSubscriptionService.applySemiPlanWithPayment(
      ctx.userId,
      dto.semiPlanId,
      ctx.ipAddress,
    );
  }
}
