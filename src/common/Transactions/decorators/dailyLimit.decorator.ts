import { SetMetadata } from '@nestjs/common';
import { TransactionType } from '@prisma/client';

export const DAILY_LIMIT_KEY = 'dailyLimitType';

export const DailyLimit = (type: TransactionType) =>
  SetMetadata(DAILY_LIMIT_KEY, type);
