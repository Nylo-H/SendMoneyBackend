    import { Module } from '@nestjs/common';
    import { HttpModule } from '@nestjs/axios';
    import { CampayService } from './campay.service';
    import { CampayController } from './campay.controller';
    import { ConfigModule } from '@nestjs/config';

    @Module({
      imports: [
        ConfigModule, // Assure-toi que ConfigModule est bien là
        HttpModule, // Ajoute HttpModule ici
      ],
      providers: [CampayService],
      exports: [CampayService],
      controllers: [CampayController],
    })
    export class CampayModule {}
    
