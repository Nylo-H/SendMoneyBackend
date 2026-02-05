import { Module } from '@nestjs/common';
import { KycController } from './kyc.controller';
import { KycService } from './kyc.service';
import { JwtCustomModule } from 'src/jwt/jwt.module';

@Module({
  controllers: [KycController],
  providers: [KycService,JwtCustomModule],
  imports:[JwtCustomModule]
})
export class KycModule {}
