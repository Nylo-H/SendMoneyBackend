import { Module } from '@nestjs/common';
import { AdminsService } from './admin.service';
import { AdminsController } from './admin.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { CryptoModule } from '../crypto/crypto.module';
import { AuthModule } from '../auth/auth.module';
import { PassportModule } from '@nestjs/passport';
import { AuditModule } from 'src/audit/audit.module';

@Module({
  imports: [
    PrismaModule,
    CryptoModule,
    AuthModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    AuditModule,
  ],
  providers: [AdminsService],
  controllers: [AdminsController],
})
export class AdminsModule {}
// backend/src/admin/admin.module.ts