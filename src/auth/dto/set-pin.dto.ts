import { IsNotEmpty, IsString, Matches, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SetPinDto {
  @ApiProperty({
    description: 'Code PIN à 4 chiffres',
    example: '1234',
  })
  @IsNotEmpty({ message: 'Le code PIN ne peut pas être vide.' })
  @IsString({ message: 'Le code PIN doit être une chaîne de caractères.' })
  @Length(4, 4, { message: 'Le code PIN doit contenir exactement 4 chiffres.' })
  @Matches(/^\d{4}$/, { message: 'Le code PIN doit être composé uniquement de chiffres.' })
  pin!: string;
}
