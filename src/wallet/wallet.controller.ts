import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { WalletService } from './wallet.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';

@ApiTags('Wallet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('me')
  @ApiOperation({
    summary: "Récupérer le portefeuille de l'utilisateur connecté",
  })
  @ApiResponse({
    status: 200,
    description: 'Portefeuille retourné avec succès.',
  })
  async getMyWallet(@Req() req: any) {
    const userId = req.user.id;
    return this.walletService.getUserWallet(userId);
  }

  @Get(':userId')
  @ApiOperation({
    summary: "Récupérer le portefeuille d'un utilisateur spécifique",
  })
  @ApiParam({ name: 'userId', description: "UUID de l'utilisateur cible" })
  @ApiResponse({
    status: 200,
    description: 'Portefeuille retourné avec succès.',
  })
  async getWallet(@Param('userId') userId: string) {
    return this.walletService.getWalletByUserId(userId);
  }

  @Get('transaction/:reference')
  @ApiOperation({ summary: 'Récupérer une transaction par référence' })
  @ApiParam({
    name: 'reference',
    description: 'Référence unique de la transaction',
  })
  @ApiResponse({
    status: 200,
    description: 'Transaction retournée avec succès.',
  })
  async getTransaction(@Param('reference') reference: string) {
    return this.walletService.getTransaction(reference);
  }
}
