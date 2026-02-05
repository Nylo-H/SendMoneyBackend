import { IsOptional, IsString, IsEnum, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export enum WalletOperationType {
  CASH_IN = 'CASH_IN',
  CASH_OUT = 'CASH_OUT',
  TRANSFER = 'TRANSFER',
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
}

export class WalletTransactionMetadataDto {
  @ApiPropertyOptional({ description: 'UUID du provider concerné' })
  @IsOptional()
  @IsUUID()
  providerId?: string;

  @ApiPropertyOptional({ description: 'UUID du superProvider concerné' })
  @IsOptional()
  @IsUUID()
  superProviderId?: string;

  @ApiPropertyOptional({
    description: "Type d'opération du portefeuille",
    enum: WalletOperationType,
  })
  @IsOptional()
  @IsEnum(WalletOperationType)
  type?: WalletOperationType;
}
