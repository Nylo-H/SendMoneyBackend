import {
  IsString,
  IsBoolean,
  IsOptional,
  IsNumber,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class FeeDto {
  @ApiProperty({
    description: "Type d'opération concernée (ex: withdrawal, deposit)",
  })
  @IsString()
  operationType: string;

  @ApiPropertyOptional({ description: "Montant fixe appliqué à l'opération" })
  @IsNumber()
  amountFixe?: number;

  @ApiPropertyOptional({ description: "Pourcentage appliqué à l'opération" })
  @IsNumber()
  percentage?: number;

  @ApiPropertyOptional({
    description: 'Montant minimum applicable',
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  minAmount?: number;

  @ApiPropertyOptional({
    description: 'Montant maximum applicable',
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  maxAmount?: number;

  @ApiProperty({
    description: 'Statut de la règle de frais (ex: active, inactive)',
  })
  @IsString()
  status: string;

  @ApiPropertyOptional({ description: 'Indique si la règle est active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
