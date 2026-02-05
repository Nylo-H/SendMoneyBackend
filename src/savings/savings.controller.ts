import { Controller, Post, Body, Param } from '@nestjs/common';
import { SavingsService } from './savings.service';
import { CreateSavingDto } from './dto/create-saving.dto';
import { GetRequestContext } from 'src/common/decorators/request-context.decorator';
import type { RequestContextData } from 'src/common/decorators/request-context.decorator';
import { ContributeSavingDto } from './dto/contribute-saving.dto';

@Controller('savings')
export class SavingsController {
  constructor(private readonly savingsService: SavingsService) {}

  // 1️⃣ Création d'une épargne
  @Post('create')
  async create(
    @GetRequestContext() ctx: RequestContextData,
    @Body() dto: CreateSavingDto,
  ) {
    const userId = ctx.userId;
    return this.savingsService.createSaving(userId, dto);
  }

  // 2️⃣ Contribution à l'épargne
  @Post('/contribute/:id')
  async contribute(
    @GetRequestContext() ctx: RequestContextData,
    @Param('id') savingId: string,
    @Body() dto: ContributeSavingDto,
  ) {
    return this.savingsService.contribute(
      ctx.userId,
      savingId,
      BigInt(dto.amountMinor),
      ctx.ipAddress,
    );
  }

  // 3️⃣ Retrait / rupture anticipée
  @Post('/withdraw/:id')
  async withdraw(
    @GetRequestContext() ctx: RequestContextData,
    @Param('id') savingId: string,
  ) {
    return this.savingsService.withdraw(ctx.userId, savingId, ctx.ipAddress);
  }
}
