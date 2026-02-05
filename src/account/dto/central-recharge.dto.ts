import { IsNotEmpty, IsNumber, IsOptional, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CentralRechargeDto {
  @ApiProperty({
    description: 'Montant à recharger en minor units (ex: centimes)',
    minimum: 1,
    example: 10000,
  })
  @IsNumber()
  @Min(1, { message: 'Le montant doit être supérieur à 0' })
  amountMinor: number;

  @ApiProperty({
    description: "Référence unique de l'opération",
    example: 'RECHARGE-2025-001',
  })
  @IsNotEmpty({ message: 'Référence obligatoire' })
  reference: string;

  @ApiPropertyOptional({
    description: "Description facultative de l'opération",
    example: 'Recharge manuelle du compte central',
  })
  @IsOptional()
  description?: string;
}
