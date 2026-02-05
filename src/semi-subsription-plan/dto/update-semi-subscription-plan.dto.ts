import {
  IsOptional,
  IsString,
  IsNumber,
  IsInt,
  Min,
  IsBoolean,
  IsNotEmpty,
} from 'class-validator';
import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';

export class UpdateSemiSubscriptionPlanDto {
  @ApiPropertyOptional({ description: 'Nom du plan semi-abonnement' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: 'Prix du plan en minor units (ex: centimes)',
  })
  @IsOptional()
  @IsNumber()
  price?: number;

  @ApiProperty({ description: 'Plafond journalier du plan (ex: "10000")' })
  @IsString()
  @IsNotEmpty()
  dailyCeiling: string;

  @ApiPropertyOptional({ description: 'Durée du plan en heures', minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  durationHours?: number;

  @ApiPropertyOptional({ description: 'Indique si le plan est actif' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
