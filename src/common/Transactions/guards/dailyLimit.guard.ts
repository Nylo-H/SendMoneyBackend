import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TransactionType } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { DAILY_LIMIT_KEY } from '../decorators/dailyLimit.decorator';

@Injectable()
export class DailyLimitGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.user.id;
    const amountMinor = BigInt(request.body.amountMinor);

    const type = this.reflector.get<TransactionType>(
      DAILY_LIMIT_KEY,
      context.getHandler(),
    );
    if (!type) throw new Error('Transaction type not specified');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { _sum } = await this.prisma.transaction.aggregate({
      _sum: { amountMinor: true },
      where: {
        userId,
        type,
        createdAt: { gte: today },
        status: 'COMPLETED',
      },
    });

    const dailyUsed = BigInt(_sum?.amountMinor ?? 0);

    const subscription = await this.prisma.subscription.findFirst({
      where: {
        userId,
        status: 'ACTIVE',
        startDate: { lte: new Date() },
        endDate: { gte: new Date() },
      },
      include: { plan: true },
    });

    if (!subscription) throw new ForbiddenException('No active subscription');

    const dailyCeiling = BigInt(subscription.plan.dailyCeiling.toString());

    if (dailyUsed + amountMinor > dailyCeiling) {
      throw new ForbiddenException('Daily ceiling reached');
    }

    return true;
  }
}
