import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { TransferService } from './transfer.service';
import { TransferDto } from './dto/transfer.dto';
import { TransactionType } from '@prisma/client';
import { DailyLimit } from 'src/common/Transactions/decorators/dailyLimit.decorator';
import { DailyLimitGuard } from 'src/common/Transactions/guards/dailyLimit.guard';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';

@ApiTags('Transfer')
@ApiBearerAuth()
@Controller('transfer')
export class TransferController {
  constructor(private readonly transferService: TransferService) {}

  @Post()
  @UseGuards(DailyLimitGuard)
  @DailyLimit(TransactionType.TRANSFER_OUT)
  @ApiOperation({ summary: 'Effectuer un transfert vers un autre utilisateur' })
  @ApiResponse({ status: 201, description: 'Transfert effectué avec succès.' })
  @ApiResponse({
    status: 400,
    description: 'Échec du transfert ou validation incorrecte.',
  })
  async createTransfer(@Body() dto: TransferDto, @Req() req: any) {
    const ipAddress = req.ip;
    const userId = req.user.id;
    return this.transferService.executeTransfer(userId, dto, ipAddress);
  }
}
