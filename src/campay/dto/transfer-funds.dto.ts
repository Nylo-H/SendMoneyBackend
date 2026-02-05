// backend/src/campay/dto/transfer-funds.dto.ts
import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

/**
 * DTO pour les requêtes de transfert.
 */
export class TransferFundsDto {
  @IsNumber()
  @IsNotEmpty()
  amount: number;

  @IsString()
  @IsNotEmpty()
  toPhoneNumber: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsString()
  @IsNotEmpty()
  pin: string;
}
