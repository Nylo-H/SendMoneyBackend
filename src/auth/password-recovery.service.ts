// backend/src/password-recovery/password-recovery.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { v4 as uuidv4 } from 'uuid';
import * as bcrypt from 'bcrypt';

@Injectable()
export class PasswordRecoveryService {
  private readonly otpCache = new Map<string, { otp: string; expiration: Date }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Envoie un e-mail de réinitialisation de mot de passe à un utilisateur.
   * @param email L'adresse e-mail de l'utilisateur.
   */
  async sendPasswordResetEmail(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email }, include: { credentials: true } });

    if (!user || !user.credentials) {
      throw new BadRequestException("Si l'email existe, un lien de réinitialisation a été envoyé.");
    }

    const resetToken = uuidv4();
    const resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    await this.prisma.credential.update({
      where: { userId: user.id },
      data: {
        resetPasswordToken: resetToken,
        resetPasswordExpiresAt: resetTokenExpiresAt,
      },
    });

    await this.emailService.sendResetPasswordEmail(email, resetToken);
  }

  /**
   * Réinitialise le mot de passe de l'utilisateur.
   * @param token Le token de réinitialisation.
   * @param newPassword Le nouveau mot de passe.
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const credential = await this.prisma.credential.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpiresAt: { gt: new Date() },
      },
      include: { user: true },
    });

    if (!credential) {
      throw new BadRequestException('Le token de réinitialisation est invalide ou a expiré.');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.prisma.credential.update({
      where: { id: credential.id },
      data: {
        passwordHash: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpiresAt: null,
        lastPasswordChangeAt: new Date(),
      },
    });
  }

  async resendVerificationEmail(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) throw new BadRequestException('Utilisateur non trouvé.');
    if (user.isVerified) throw new BadRequestException('Cet utilisateur est déjà vérifié.');

    const otp = this.generateOtp();
    this.otpCache.set(email, { otp, expiration: new Date(Date.now() + 5 * 60 * 1000) });

    await this.emailService.sendVerificationEmail(email, otp);
  }

  async verifyOtp(email: string, otp: string): Promise<void> {
    const storedOtp = this.otpCache.get(email);

    if (!storedOtp || storedOtp.otp !== otp || storedOtp.expiration < new Date()) {
      throw new BadRequestException('Le code OTP est invalide ou a expiré.');
    }

    await this.prisma.user.update({
      where: { email },
      data: { isVerified: true },
    });

    this.otpCache.delete(email);
  }
}
