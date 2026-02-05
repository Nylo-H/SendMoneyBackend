import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSemiSubscriptionPlanDto {
  @ApiProperty({ description: 'Nom du plan semi-abonnement' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Prix du plan en minor units (ex: centimes)' })
  @IsNumber()
  price: number;

  @ApiProperty({ description: 'Plafond journalier du plan (ex: "10000")' })
  @IsString()
  @IsNotEmpty()
  dailyCeiling: string;

  @ApiProperty({ description: 'Durée du plan en heures', minimum: 1 })
  @IsInt()
  @Min(1)
  durationHours: number;

  @ApiPropertyOptional({ description: 'Indique si le plan est actif' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
