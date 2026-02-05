// dto/revoke-permissions.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsString, ArrayNotEmpty } from 'class-validator';

export class RevokePermissionsDto {
  @ApiProperty({ example: 'admin', description: 'Nom du rôle cible' })
  @IsString()
  @IsNotEmpty()
  role: string;

  @ApiProperty({
    example: ['user.delete', 'subscription.deactivate'],
    description: 'Liste des permissions à révoquer',
    isArray: true,
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  permissions: string[];
}
