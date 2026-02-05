import { IsIP, IsOptional, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserSubscriptionPlanDTO {
  @ApiProperty({ description: "UUID de l'utilisateur souscripteur" })
  @IsUUID()
  userId: string;

  @ApiProperty({ description: 'UUID du plan de souscription choisi' })
  @IsUUID()
  subscriptionPlanId: string;

  @ApiPropertyOptional({
    description: "Adresse IP de l'utilisateur (optionnelle)",
  })
  @IsIP()
  @IsOptional()
  ipAddress: string;
}
