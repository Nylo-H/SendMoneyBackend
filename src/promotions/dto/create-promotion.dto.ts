import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PromotionTargetType } from '@prisma/client';

export class CreatePromotionDto {
  @ApiProperty({ description: 'Nom de la promotion' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Catégorie de la promotion' })
  @IsString()
  category: string;

  @ApiProperty({
    enum: PromotionTargetType,
    description: 'Type de cible de la promotion',
  })
  @IsEnum(PromotionTargetType)
  targetType: PromotionTargetType;

  @ApiPropertyOptional({
    description: 'UUID de la cible spécifique (optionnel)',
  })
  @IsOptional()
  @IsString()
  targetId?: string;

  @ApiProperty({ description: 'Nouvelle valeur appliquée par la promotion' })
  @IsNumber()
  newValue: number;

  @ApiProperty({ description: 'Date de début de la promotion (ISO 8601)' })
  @IsDateString()
  startDate: Date;

  @ApiProperty({ description: 'Date de fin de la promotion (ISO 8601)' })
  @IsDateString()
  endDate: Date;

  @ApiPropertyOptional({ description: 'Indique si la promotion est active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
