import { 
  IsString, 
  IsNotEmpty, 
  IsEmail, 
  IsPhoneNumber, 
  MinLength, 
  MaxLength, 
  IsUUID, 
  IsOptional 
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAdminDto {
  @ApiProperty({ description: "Prénom de l'administrateur", example: "Jean" })
  @IsNotEmpty()
  @IsString()
  firstName: string;

  @ApiProperty({ description: "Nom de famille de l'administrateur", example: "Durand" })
  @IsNotEmpty()
  @IsString()
  lastName: string;

  @ApiProperty({ description: "Adresse email de l'administrateur", example: "jean.durand@gmail.com" })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({ description: "Numéro de téléphone (format Cameroun)", example: "+237695655255" })
  @IsNotEmpty()
  @IsPhoneNumber('CM')
  phoneNumber: string;

  @ApiProperty({ description: "Mot de passe (minimum 8 caractères)", example: "P@ssword123" })
  @IsNotEmpty()
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères.' })
  password: string;

  @ApiProperty({ description: "Code PIN à 4 chiffres", example: "1234" })
  @IsNotEmpty()
  @MinLength(4, { message: 'Le code PIN doit contenir 4 chiffres.' })
  @MaxLength(4, { message: 'Le code PIN doit contenir 4 chiffres.' })
  pin: string;

  @ApiPropertyOptional({ description: "Identifiant du département (UUID)", example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  departmentId?: string;
  
  @ApiProperty({ description: "Identifiant du rôle (UUID)", example: "c9b1c2d0-1234-5678-abcd-987654321000" })
  @IsNotEmpty()
  @IsUUID()
  roleId: string;
}
