import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../prisma/prisma.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EmailModule } from '../email/email.module';
import { CryptoModule } from '../crypto/crypto.module';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './jwt.strategy';
import { MulterModule } from '@nestjs/platform-express';
import { PasswordRecoveryService } from './password-recovery.service';
import * as fs from 'fs';
import * as path from 'path';
import { AuditModule } from 'src/audit/audit.module';
import { JwtCustomModule  } from '../jwt/jwt.module';

@Module({
  imports: [
    PrismaModule,
    AuditModule,
    EmailModule,
    CryptoModule,
    JwtCustomModule,
    MulterModule,
    ConfigModule.forRoot({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const privateKeyPath = configService.get<string>('JWT_PRIVATE_KEY_PATH');
        const publicKeyPath = configService.get<string>('JWT_PUBLIC_KEY_PATH');
        const expiresIn = configService.get<string>('JWT_EXPIRATION_TIME');

        if (!privateKeyPath || !publicKeyPath || !expiresIn) {
          throw new Error('JWT keys or expiration time are not defined in the environment variables.');
        }

        const absolutePrivateKeyPath = path.resolve(process.cwd(), privateKeyPath);
        const absolutePublicKeyPath = path.resolve(process.cwd(), publicKeyPath);

        if (!fs.existsSync(absolutePrivateKeyPath) || !fs.existsSync(absolutePublicKeyPath)) {
          throw new Error(`JWT key files not found at ${absolutePrivateKeyPath} or ${absolutePublicKeyPath}`);
        }

        const privateKey = fs.readFileSync(absolutePrivateKeyPath, 'utf8');
        const publicKey = fs.readFileSync(absolutePublicKeyPath, 'utf8');

        return {
          privateKey,
          publicKey,
          signOptions: {
            algorithm: 'RS256',
            expiresIn,
          },
          verifyOptions: {
            algorithms: ['RS256'],
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, PasswordRecoveryService],
  exports: [AuthService, PasswordRecoveryService],
})
export class AuthModule {}
