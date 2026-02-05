// backend/src/auth/auth.controller.ts

import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Req,
  BadRequestException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { PasswordRecoveryService } from './password-recovery.service';
import { RegisterClientDto } from '../dtos/client.dto';
import { LoginUserDto } from './dto/LoginUserDto.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { SetPinDto } from './dto/set-pin.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { GetUser } from './decorators/get-user.decorator';
import type { User } from '@prisma/client';
import { getClientIp } from 'src/utils/ip-address.util'; // ✅ import de notre utilitaire

import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { Public } from './decorators/public.decorator';
import { ThrottlerGuard } from '@nestjs/throttler';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordRecoveryService: PasswordRecoveryService,
  ) {}

  // ---------- Routes Auth ----------

  @Post('register')
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Inscription d'un nouveau client avec upload de fichiers",
  })
  @ApiConsumes('multipart/form-data')
  async registerClient(
    @Body() data: RegisterClientDto,
    @Req() req: Request,
  ) {
    const ipAddress = getClientIp(req); // ✅ appel du helper
    return this.authService.registerClient(data, ipAddress);
  }

  @Post('login')
  @Public()
  @UseGuards(ThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Connexion avec email et mot de passe' })
  @ApiBody({ type: LoginUserDto })
  async login(@Body() loginData: LoginUserDto, @Req() req: Request) {
    const ipAddress = getClientIp(req); // ✅ idem
    return this.authService.login(loginData, ipAddress);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Obtenir un nouvel access token avec un refresh token' })
  async refresh(
    @Body('refreshToken') refreshToken: string,
    @Req() req: Request,
  ) {
    if (!refreshToken) {
      throw new BadRequestException('Refresh token requis');
    }
    const ipAddress = getClientIp(req);
    return this.authService.refreshTokens(refreshToken, ipAddress);
  }

  @Public()
  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Vérifier un code OTP envoyé par email' })
  async verifyOtp(@Body() verifyOtpDto: VerifyOtpDto, @Req() req: Request) {
    const ipAddress = getClientIp(req);
    return this.authService.verifyOtp(verifyOtpDto.email, verifyOtpDto.otp);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('set-pin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Définir un code PIN à 4 chiffres (protégé)' })
  @ApiBody({ type: SetPinDto })
  async setPin(
    @GetUser() user: User,
    @Body() setPinDto: SetPinDto,
    @Req() req: Request,
  ) {
    const ipAddress = getClientIp(req);
    return this.authService.setPin(user.id, setPinDto.pin, ipAddress);
  }

  // ---------- Password Recovery Routes ----------

  @Post('password/forgot')
  @Public()
  @HttpCode(HttpStatus.OK)
  async sendPasswordResetEmail(@Body('email') email: string) {
    return this.passwordRecoveryService.sendPasswordResetEmail(email);
  }

  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  async resetPassword(
    @Body('token') token: string,
    @Body('newPassword') newPassword: string,
  ) {
    return this.passwordRecoveryService.resetPassword(token, newPassword);
  }

  @Post('resend-verification-email')
  @Public()
  @HttpCode(HttpStatus.OK)
  async resendVerificationEmail(@Body('email') email: string) {
    return this.passwordRecoveryService.resendVerificationEmail(email);
  }
}
