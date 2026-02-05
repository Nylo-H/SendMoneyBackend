import { NestFactory } from '@nestjs/core';
import { AppModule } from 'src/app.module';
import { PermissionsService } from '../permissions.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const permissionsService = app.get(PermissionsService);

  await permissionsService.syncPermissions();

  console.log('✅ Permissions synchronisées avec succès.');
  await app.close();
}

bootstrap();
