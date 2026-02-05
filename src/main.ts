import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { ValidationPipe } from '@nestjs/common';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { ThrottlerGuard } from '@nestjs/throttler';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Permet à l'application de servir des fichiers statiques depuis le dossier 'uploads'
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
  });

  // Active CORS pour autoriser les requêtes depuis votre frontend
  app.enableCors();

  // Configuration cruciale pour récupérer l'adresse IP réelle derrière un proxy
  app.set('trust proxy', true);

  // Active la validation des données pour tous les endpoints en utilisant les DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Intercepteur global pour logging
  app.useGlobalInterceptors(app.get(LoggingInterceptor));

  // Gestion globale des exceptions
  app.useGlobalFilters(app.get(GlobalExceptionFilter));

  // 🔥 Activation du ThrottlerGuard global pour limiter les requêtes
  app.useGlobalGuards(app.get(ThrottlerGuard));

  // ✅ Configuration Swagger
  const config = new DocumentBuilder()
    .setTitle('API Documentation')
    .setDescription('Documentation de mon API NestJS avec Swagger')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
