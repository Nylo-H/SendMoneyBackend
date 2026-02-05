import { IsNotEmpty, IsString, IsEmail, Length, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyOtpDto {
  @ApiProperty({
    description: "Adresse email de l'utilisateur qui a reçu l'OTP",
    example: "user@example.com",
  })
  @IsNotEmpty()
  @IsEmail({}, { message: "L'adresse email doit être valide." })
  email!: string;

  @ApiProperty({
    description: "Code OTP à 6 chiffres reçu par l'utilisateur",
    example: "482913",
  })
  @IsNotEmpty()
  @IsString()
  @Length(6, 6, { message: 'Le code OTP doit contenir exactement 6 chiffres.' })
  @Matches(/^\d{6}$/, { message: 'Le code OTP doit être composé uniquement de chiffres.' })
  otp!: string;
}
