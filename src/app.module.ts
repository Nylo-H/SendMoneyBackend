import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { EmailModule } from './email/email.module';
import { AuthModule } from './auth/auth.module';
import { CryptoModule } from './crypto/crypto.module';
import { CampayModule } from './campay/campay.module';
import { ScriptModule } from './script/script.module';
import { AdminsModule } from './admin/admin.module';
import { FeeModule } from './fee/fee.module';
import { SubscriptionPlanModule } from './subscription-plan/subscription-plan.module';
import { SemiSubsriptionPlanModule } from './semi-subsription-plan/semi-subsription-plan.module';
import { PromotionsModule } from './promotions/promotions.module';
import { DepartementModule } from './departement/departement.module';
import { AuditModule } from './audit/audit.module';
import { WalletModule } from './wallet/wallet.module';
import { AuditIpMiddleware } from './common/middleware/audit-ip.middleware';
import { JwtCustomModule } from './jwt/jwt.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';

import { AuthMiddleware } from './common/middleware/auth.middleware';
import { LoggingInterceptorModule } from './common/interceptors/logging.interceptor.module';
import { SavingsModule } from './savings/savings.module';
import { KycModule } from './kyc/kyc.module';
import { ProviderModule } from './provider/provider.module';
import { SuperProviderModule } from './super-provider/super-provider.module';
import { UserSubscriptionModule } from './user-subscription/user-subscription.module';
import { TransferModule } from './transfer/transfer.module';
import { AccountModule } from './account/account.module';
import { RbacModule } from './common/rbac/rbac.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HttpModule,
    PrismaModule,
    EmailModule,
    AuthModule,
    CryptoModule,
    CampayModule,
    ScriptModule,
    AdminsModule,
    FeeModule,
    SubscriptionPlanModule,
    RbacModule,
    SemiSubsriptionPlanModule,
    PromotionsModule,
    DepartementModule,
    AuditModule,
    WalletModule,
    JwtCustomModule,
    ProviderModule,
    SuperProviderModule,
    SavingsModule,
    TransferModule,
    KycModule,
    UserSubscriptionModule,
    AccountModule,

    // ✅ Nouvelle syntaxe Throttler v6+
    ThrottlerModule.forRoot({
      // throttlers:[{limit:4,ttl:60*1000,blockDuration:10*1000}],
      throttlers: [{ limit: 4, ttl: 60 * 1000, blockDuration: 2 * 1000 }],
      // errorMessage:'Trop de tentative échouées veuillez réessayer plus tard',
    }),

    LoggingInterceptorModule,
    SavingsModule,
    KycModule,
    TransferModule,
    AccountModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard, // ✅ activation globale
    },
    Reflector,
    GlobalExceptionFilter,
    LoggingInterceptor,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AuditIpMiddleware).forRoutes('*');
    // middleware global
  }
}
