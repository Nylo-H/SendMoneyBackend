import { IsUUID, IsIP } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UserSubscriptionSemiPlanDto {
  @ApiProperty({ description: "UUID de l'utilisateur souscripteur" })
  @IsUUID()
  userId: string;

  @ApiProperty({ description: 'UUID du semi-plan à appliquer' })
  @IsUUID()
  semiPlanId: string;

  @ApiProperty({ description: "Adresse IP de l'utilisateur" })
  @IsIP()
  ipAddress: string;
}
