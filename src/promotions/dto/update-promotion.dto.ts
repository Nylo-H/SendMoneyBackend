import {
  IsOptional,
  IsString,
  IsEnum,
  IsDateString,
  IsBoolean,
  IsNumber,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PromotionTargetType } from '@prisma/client';

export class UpdatePromotionDto {
  @ApiPropertyOptional({ description: 'Nom de la promotion' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Catégorie de la promotion' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({
    enum: PromotionTargetType,
    description: 'Type de cible de la promotion',
  })
  @IsOptional()
  @IsEnum(PromotionTargetType)
  targetType?: PromotionTargetType;

  @ApiPropertyOptional({
    description: 'UUID de la cible spécifique (optionnel)',
  })
  @IsOptional()
  @IsString()
  targetId?: string;

  @ApiPropertyOptional({
    description: 'Nouvelle valeur appliquée par la promotion',
  })
  @IsOptional()
  @IsNumber()
  newValue?: number;

  @ApiPropertyOptional({
    description: 'Date de début de la promotion (ISO 8601)',
  })
  @IsOptional()
  @IsDateString()
  startDate?: Date;

  @ApiPropertyOptional({
    description: 'Date de fin de la promotion (ISO 8601)',
  })
  @IsOptional()
  @IsDateString()
  endDate?: Date;

  @ApiPropertyOptional({ description: 'Indique si la promotion est active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
