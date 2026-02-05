import { 
  Body, 
  Controller, 
  Post, 
  UsePipes, 
  ValidationPipe, 
  UseGuards, 
  Req, 
  BadRequestException 
} from '@nestjs/common';
import { AdminsService } from './admin.service';
import { CreateAdminDto } from './dto/create-admin.dto';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { TypeUtilisateur } from '@prisma/client';
import { ApiTags, ApiBearerAuth, ApiResponse, ApiOperation } from '@nestjs/swagger';
import type { Request } from 'express';
import { Permissions } from '../common/rbac/decorators/permissions.decorator'; 
import { permission } from 'process';
import type { RequestWithUser } from '../common/interfaces/request-with-user.interface';

@ApiTags('Admins')
@ApiBearerAuth()
@Controller('admins')
export class AdminsController {
  constructor(private readonly adminsService: AdminsService) {}

  // ---------- Méthode pour récupérer l'IP ----------
  private getIpAddress(req: RequestWithUser): string {
    let ip = req.ip ?? req.socket?.remoteAddress ?? 'unknown';
    if (ip.startsWith('::ffff:')) ip = ip.replace('::ffff:', '');
    if (ip === '::1') ip = '127.0.0.1';
    return ip;
  }

  // ---------- Méthode pour récupérer l'ID utilisateur ----------
  private getUserId(req: RequestWithUser): string {
    const userId = req.user?.id;
    if (!userId) {
      throw new BadRequestException('User ID is missing from request');
    }
    return userId;
  }

  @Post()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(TypeUtilisateur.superadmin)
  @Permissions('admin.create')
  @UsePipes(new ValidationPipe({ transform: true }))
  @ApiOperation({ summary: 'Créer un nouvel administrateur' })
  @ApiResponse({ status: 201, description: 'Administrateur créé avec succès.' })
  @ApiResponse({ status: 400, description: 'Requête invalide (erreurs de validation).' })
  @ApiResponse({ status: 401, description: 'Non autorisé (JWT manquant ou invalide).' })
  @ApiResponse({ status: 403, description: 'Accès interdit (rôle insuffisant).' })
  async createAdmin(@Body() createAdminDto: CreateAdminDto, @Req() req: RequestWithUser) {
    const ipAddress = this.getIpAddress(req);
    const superAdminId = this.getUserId(req);
    return this.adminsService.createAdmin(createAdminDto, superAdminId, ipAddress);
  }
}
