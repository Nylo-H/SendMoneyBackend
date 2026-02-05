import { ApiProperty } from '@nestjs/swagger';

export class LoginResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;



  @ApiProperty()
  accessToken: string;

  // Si tu veux, tu peux mettre permissions ici, mais dans une app sécurisée,
  // il vaut mieux ne pas les envoyer au login
}
