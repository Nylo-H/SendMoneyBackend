import {
  Controller,
  Post,
  UseGuards,
  UploadedFiles,
  BadRequestException,
  UseInterceptors,
  Param,
  Body,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { KycService } from './kyc.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { GetRequestContext } from 'src/common/decorators/request-context.decorator';
import type { RequestContextData } from 'src/common/decorators/request-context.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Permissions } from '../common/rbac/decorators/permissions.decorator';
import { TypeUtilisateur } from '@prisma/client';
import { SubmitKycDto } from './dto/submit-kyc.dto';

// ---------- Fonction pour générer un nom de fichier unique ----------
function editFileName(req: Express.Request, file: Express.Multer.File, callback: Function) {
  const name = file.originalname.split('.')[0];
  const fileExtName = extname(file.originalname);
  const timestamp = Date.now();
  callback(null, `${name}-${timestamp}${fileExtName}`);
}

@ApiTags('KYC')
@ApiBearerAuth()
@Controller('kyc')
export class KycController {
  constructor(private readonly kycService: KycService) {}

  // ---------- Route pour soumettre les documents KYC ----------
  @Post('submit')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'idCardFront', maxCount: 1 },
        { name: 'idCardBack', maxCount: 1 },
        { name: 'userPhoto', maxCount: 1 },
        { name: 'selfieWithIdCard', maxCount: 1 },
      ],
      {
        storage: diskStorage({
          destination: './uploads',
          filename: editFileName,
        }),
      },
    ),
  )
  @ApiOperation({ summary: 'Soumettre ou mettre à jour les documents KYC' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 201, description: 'KYC soumise avec succès' })
  @ApiResponse({ status: 400, description: 'Fichiers manquants ou invalides' })
  async submitKyc(
    @UploadedFiles() files: SubmitKycDto,
    @GetRequestContext() context: RequestContextData, // ✅ Récupère userId + ipAddress
  ) {
    const { userId, ipAddress } = context;

    // ✅ Vérification des fichiers
    if (
      !files ||
      !files.idCardFront ||
      !files.idCardBack ||
      !files.userPhoto ||
      !files.selfieWithIdCard
    ) {
      throw new BadRequestException(
        'Tous les fichiers requis doivent être téléchargés (CNI recto/verso, photo, selfie).',
      );
    }

    return this.kycService.submitKyc(userId, files, ipAddress);
  }

  // ---------- Route pour valider ou rejeter la KYC (admin uniquement) ----------
 @Post('validate/:userId')
  @Roles(TypeUtilisateur.superadmin, TypeUtilisateur.admin)
  @Permissions('admin.validatestatusKYC')
  @ApiOperation({ summary: 'Valider ou rejeter la KYC d’un utilisateur (admin)' })
  @ApiResponse({ status: 200, description: 'KYC validée ou rejetée' })
  @ApiResponse({ status: 404, description: 'Aucune KYC trouvée pour cet utilisateur' })
async validateKyc(
  @GetRequestContext() context: RequestContextData,
  @Param('userId') userId: string,
  @Body('status') status: 'APPROVED' | 'REJECTED',
) {
  const { userId: adminId, ipAddress } = context;

  // ✅ Conversion string → enum local
  const kycStatus = status === 'APPROVED' ? 'APPROVED' : 'REJECTED';

  return this.kycService.validateKyc(userId, kycStatus as any, adminId, ipAddress);
}

}
