// backend/src/script/script.module.ts
import { Module } from '@nestjs/common';
import { ScriptService } from './script.service';
import { CryptoModule } from '../crypto/crypto.module';
import { PrismaModule } from '../prisma/prisma.module';
@Module({
  providers: [ScriptService],
  imports: [CryptoModule, PrismaModule],
})
export class ScriptModule {}
  