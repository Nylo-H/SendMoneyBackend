import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { CampayService } from './campay.service';
import { RequestPaymentDto } from './dto/RequestPayment.dto';
import { WithdrawFundsDto } from './dto/WithdrawFunds.dto';
import { TransferFundsDto } from './dto/transfer-funds.dto';
import { KycGuard } from 'src/kyc/guards/kyc.guards';
import { RequireKyc } from 'src/kyc/decorators/require-kyc.decorator';

@Controller('campay')
export class CampayController {
  constructor(private readonly campayService: CampayService) {}

  /**
   * Endpoint pour déclencher une demande de paiement.
   * La route est accessible via POST /campay/request-payment.
   * @param requestPaymentDto Les données de la requête de paiement.
   */
  
  // @UseGuards(KycGuard)
  // @RequireKyc()
  @Post('request-payment')
  async requestPayment(@Body() requestPaymentDto: RequestPaymentDto) {
    // La validation des données est gérée automatiquement par NestJS
    // grâce au DTO et au ValidationPipe (à configurer dans le main.ts).
    const { amount, phoneNumber, description } = requestPaymentDto;
    return this.campayService.requestPayment(amount, phoneNumber, description);
  }

  /**
   * Endpoint pour déclencher une demande de retrait.
   * La route est accessible via POST /campay/withdraw-funds.
   * @param withdrawFundsDto Les données de la requête de retrait.
   */
  @Post('withdraw-funds')
  async withdrawFunds(@Body() withdrawFundsDto: WithdrawFundsDto) {
    const { amount, phoneNumber, description, pin } = withdrawFundsDto;
    // TODO: Implémenter la logique de vérification du PIN ici
    // ou dans un service dédié.
    return this.campayService.withdrawFunds(amount, phoneNumber, description);
  }

  /**
   * Endpoint pour déclencher une demande de transfert.
   * La route est accessible via POST /campay/transfer-funds.
   * @param transferFundsDto Les données de la requête de transfert.
   */
  @Post('transfer-funds')
  async transferFunds(@Body() transferFundsDto: TransferFundsDto) {
    const { amount, toPhoneNumber, description, pin } = transferFundsDto;
    // TODO: Implémenter la logique de vérification du PIN ici
    // ou dans un service dédié.
    return this.campayService.transferFunds(toPhoneNumber, amount, description);
  }

  /**
   * Endpoint pour obtenir le statut d'une transaction.
   * La route est accessible via GET /campay/transaction/{campayReference}.
   * @param reference La référence de la transaction Campay.
   */
  @Get('transaction/:reference')
  async getTransactionStatus(@Param('reference') reference: string) {
    return this.campayService.getTransactionStatus(reference);
  }
}
