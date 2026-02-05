// backend/src/campay/dto/RequestPayment.dto.ts
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

/**
 * DTO pour les requêtes de paiement (collect).
 */
export class RequestPaymentDto {
  @IsNumber()
  @IsNotEmpty()
  amount: number;

  @IsString()
  @IsNotEmpty()
  phoneNumber: string;

  @IsString()
  @IsOptional()
  description: string;
}
