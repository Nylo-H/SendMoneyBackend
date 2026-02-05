import { IsUUID, IsInt, Min, IsOptional, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class FundProviderDto {
  @ApiProperty({ description: 'UUID du provider à approvisionner' })
  @IsUUID()
  providerId: string;

  @ApiProperty({ description: 'Montant à transférer (en minor units)', minimum: 1 })
  @IsInt()
  @Min(1)
  amount: number;

  @ApiPropertyOptional({ description: 'Référence facultative de l\'opération' })
  @IsOptional()
  reference?: string;

  @ApiProperty({ enum: ['DEPOSIT', 'WITHDRAWAL'], description: 'Type d\'opération' })
  @IsIn(['DEPOSIT', 'WITHDRAWAL'])
  fundType: 'DEPOSIT' | 'WITHDRAWAL';
}