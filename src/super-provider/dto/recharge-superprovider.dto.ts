import { IsInt, Min, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RechargeSuperProviderDto {
  @ApiProperty({
    description: 'Montant à recharger (en minor units)',
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  amount: number;

  @ApiPropertyOptional({ description: "Référence facultative de l'opération" })
  @IsOptional()
  @IsString()
  reference?: string;
}
