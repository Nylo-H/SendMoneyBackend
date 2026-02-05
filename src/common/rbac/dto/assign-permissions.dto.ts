// dto/assign-permissions.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsString, ArrayNotEmpty } from 'class-validator';

export class AssignPermissionsDto {
  @ApiProperty({ example: 'admin', description: 'Nom du rôle cible' })
  @IsString()
  @IsNotEmpty()
  role: string;

  @ApiProperty({
    example: ['user.create', 'subscription.activate'],
    description: 'Liste des permissions à attribuer',
    isArray: true,
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  permissions: string[];
}
