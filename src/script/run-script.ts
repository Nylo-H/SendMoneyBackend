// backend/src/script/run-script.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { ScriptService } from '../script/script.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const scriptService = app.get(ScriptService);

  await scriptService.runScript();

  await app.close();
  process.exit(0); // pour quitte le processus Node.js
}

bootstrap();
