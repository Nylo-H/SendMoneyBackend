import {
  IsUUID,
  IsInt,
  Min,
  IsOptional,
  IsString,
  Matches,
  Length,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TransferDto {
  @ApiProperty({ description: 'UUID du destinataire du transfert' })
  @IsUUID()
  toUserId: string;

  @ApiProperty({
    description: 'Montant à transférer en minor units (ex: centimes)',
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  amountMinor: number;

  @ApiProperty({
    description: 'Code PIN de validation (4 à 6 chiffres)',
    pattern: '^\\d+$',
    minLength: 4,
    maxLength: 6,
  })
  @IsString()
  @Matches(/^\d+$/, { message: 'Le PIN doit contenir uniquement des chiffres' })
  @Length(4, 6, { message: 'Le PIN doit contenir entre 4 et 6 chiffres' })
  pin: string;

  @ApiPropertyOptional({ description: 'Référence facultative du transfert' })
  @IsOptional()
  @IsString()
  reference?: string;

  @ApiPropertyOptional({
    description: "Type d'opération (par défaut TRANSFER)",
  })
  @IsOptional()
  @IsString()
  operationType?: string;
}
