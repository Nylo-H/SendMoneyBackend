// backend/src/dtos/LoginUserDto.dto.ts
import { IsString, IsNotEmpty, IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginUserDto {
  @ApiProperty({
    description: "Adresse email de l'utilisateur",
    example: "admin@example.com",
  })
  @IsNotEmpty()
  @IsEmail()
  email!: string;

  @ApiProperty({
    description: "Mot de passe de l'utilisateur",
    example: "P@ssword123",
  })
  
  @IsNotEmpty()
  @IsString()
  password!: string;
}
// backend/src/dtos/LoginUserDto.dto.ts