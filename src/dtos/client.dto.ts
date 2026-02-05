// backend/src/dtos/RegisterClientDto.dto.ts
import { IsString, IsNotEmpty, IsEmail, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterClientDto {
  @ApiProperty({
    example: 'Jean',
    description: 'Prénom du client',
  })
  @IsNotEmpty()
  @IsString()
  firstName!: string;

  @ApiProperty({
    example: 'Durand',
    description: 'Nom du client',
  })
  @IsNotEmpty()
  @IsString()
  lastName!: string;

  @ApiProperty({
    example: 'jean.durand@example.com',
    description: 'Adresse email valide du client',
  })
  @IsNotEmpty()
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: '+237695655255',
    description: 'Numéro de téléphone au format international',
  })
  @IsNotEmpty()
  @IsString()
  // @Matches(/^\+\d{1,3}\d{9,15}$/, {
  //   message: 'Le format du numéro de téléphone est incorrect.',
  // })
  phoneNumber!: string;

  @ApiProperty({
    example: 'Cameroon',
    description: 'Pays du client',
  })
  @IsNotEmpty()
  @IsString()
  country!: string;

  @ApiProperty({
    example: 'P@ssword123',
    description:
      'Mot de passe du client (doit être fort : majuscules, minuscules, chiffres, caractères spéciaux)',
  })
  @IsNotEmpty()
  @IsString()
  password!: string;
}
