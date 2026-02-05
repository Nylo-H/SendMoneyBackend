// src/kyc/dto/submit-kyc.dto.ts
import { IsNotEmpty } from 'class-validator';
import { Type } from 'class-transformer';
import { Express } from 'express';

export class SubmitKycDto {
  @IsNotEmpty({ message: 'Le fichier recto de la CNI est requis.' })
  @Type(() => Object)
  idCardFront: Express.Multer.File[];

  @IsNotEmpty({ message: 'Le fichier verso de la CNI est requis.' })
  @Type(() => Object)
  idCardBack: Express.Multer.File[];

  @IsNotEmpty({ message: 'La photo de l’utilisateur est requise.' })
  @Type(() => Object)
  userPhoto: Express.Multer.File[];

  @IsNotEmpty({ message: 'Le selfie avec la CNI est requis.' })
  @Type(() => Object)
  selfieWithIdCard: Express.Multer.File[];
}
