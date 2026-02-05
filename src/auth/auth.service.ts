import {
  Injectable,UnauthorizedException,BadRequestException,InternalServerErrorException,Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { User, TypeUtilisateur, AuditStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { RegisterClientDto } from '../dtos/client.dto';
import { LoginUserDto } from './dto/LoginUserDto.dto';
import { EmailService } from '../email/email.service';
import { CryptoService } from '../crypto/crypto.service';
import { AuditAction } from '../audit/audit.constants';
import { AuditResource } from '../audit/audit.resources';
import { JwtService } from '../jwt/jwt.service';
import { ValidationStatus } from '@prisma/client';
import * as ms from 'ms';
import { LoginResponseDto } from './dto/login-response.dto';
  
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  private readonly countryCodes = new Map<string, string>([
    ['Cameroun', '+237'],
    ['Gabon', '+241'],
    ["Côte d'Ivoire", '+225'],
  ]);

  private readonly otpCache = new Map<
    string,
    { otp: string; expiration: Date }
  >();

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private emailService: EmailService,
    private cryptoService: CryptoService,
  ) {}

      private generateMatricule(): string {
        const now = new Date();
        return `${String(now.getDate()).padStart(2, '0')}${String(
          now.getMonth() + 1,
        ).padStart(2, '0')}${String(now.getFullYear()).slice(-2)}${String(
          now.getHours(),
        ).padStart(2, '0')}${String(now.getMinutes()).padStart(
          2,
          '0',
        )}${String(now.getSeconds()).padStart(2, '0')}`;
      }

      private generateReferralCode(lastName: string): string {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let randomPart = '';
        for (let i = 0; i < 4; i++)
          randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
        const namePart = lastName.substring(0, 3).toUpperCase();
        return `${namePart}${randomPart}`;
      }

      private async generateUniqueReferralCode(
        lastName: string,
      ): Promise<string> {
        let referralCode: string;
        do {
          referralCode = this.generateReferralCode(lastName);
        } while (
          await this.prisma.client.findUnique({ where: { referralCode } })
        );
        return referralCode;
      }

      private generateOtp(): string {
        return Math.floor(100000 + Math.random() * 900000).toString();
      }

      private async hashCredentials(credentials: string): Promise<string> {
        return bcrypt.hash(credentials, 10);
      }

      private checkFile(files: Express.Multer.File[] | undefined, message: string) {
        if (!files || files.length === 0) throw new BadRequestException(message);
      }

     async registerClient(
      data: RegisterClientDto,
      ipAddress: string,
    ): Promise<User> {
      const { password, country, ...userData } = data;

      // Vérifie si l'utilisateur existe déjà
      const existingUser = await this.prisma.user.findUnique({
        where: { email: userData.email },
      });
      if (existingUser) throw new BadRequestException('Utilisateur déjà existant.');

      // Vérifie le code pays
      const countryCode = this.countryCodes.get(country);
      if (!countryCode)
        throw new BadRequestException(`Pays ${country} non supporté.`);

      const fullPhoneNumber = `${countryCode}${userData.phoneNumber}`;
      const matricule = this.generateMatricule();
      const referralCode = await this.generateUniqueReferralCode(userData.lastName);
      const hashedPassword = await this.hashCredentials(password);
      const encryptedInitialBalance = this.cryptoService.encrypt('0');

      try {
        const user = await this.prisma.$transaction(async (prisma) => {
          const newUser = await prisma.user.create({
            data: {
              email: userData.email,
              phoneNumber: fullPhoneNumber,
              countryCode,
              matricule,
              typeUtilisateur: TypeUtilisateur.client,
              isVerified: false,
              isKycVerified: false, // ✅ KYC pas encore soumis
              credentials: {
                create: {
                  passwordHash: hashedPassword,
                  lastPasswordChangeAt: new Date(),
                },
              },
              client: {
                create: {
                  firstName: userData.firstName,
                  lastName: userData.lastName,
                  referralCode,
                },
              },
              wallet: {
                create: {
                  balance: encryptedInitialBalance,
                  currency: 'XAF',
                  status: 'ACTIVE',
                  createdAt: new Date(),
                },
              },
            },
            include: {
              credentials: true,
              client: true,
              wallet: true,
            },
          });

          // Audit log
          await prisma.auditLog.create({
            data: {
              userId: newUser.id,
              action: AuditAction.CLIENT_REGISTER,
              resourceType: AuditResource.USER,
              status: AuditStatus.SUCCESS,
              comment: `Utilisateur ${newUser.email} créé avec matricule ${newUser.matricule}`,
              ipAddress,
            },
          });

          return newUser;
        });

        // Génération OTP pour vérification email
        const otp = this.generateOtp();
        this.otpCache.set(user.email, {
          otp,
          expiration: new Date(Date.now() + 5 * 60 * 1000),
        });
        await this.emailService.sendVerificationEmail(user.email, otp);

        return user;
      } catch (error) {
        this.logger.error('Erreur lors de l’enregistrement', error.stack);
        throw new InternalServerErrorException(
          "Erreur lors de l'enregistrement.",
        );
      }
    }


      async verifyOtp(email: string, otp: string): Promise<boolean> {
        const storedOtp = this.otpCache.get(email);
        if (
          !storedOtp ||
          storedOtp.otp !== otp ||
          storedOtp.expiration < new Date()
        )
          throw new BadRequestException('OTP invalide ou expiré.');

        await this.prisma.user.update({
          where: { email },
          data: { isVerified: true },
        });
        this.otpCache.delete(email);
        return true;
      }

      async setPin(
        userId: string,
        pin: string,
        ipAddress: string,
      ): Promise<{ message: string }> {
        try {
          const credentials = await this.prisma.credential.findUnique({
            where: { userId },
          });
          if (!credentials) {
            await this.prisma.auditLog.create({
              data: {
                userId: userId,
                action: AuditAction.LOGIN,
                resourceType: AuditResource.USER,
                status: AuditStatus.FAILURE,
                comment:
                  'Tentative de création de PIN échouée : identifiants non trouvés',
                ipAddress,
              },
            });
            throw new UnauthorizedException('Identifiants non trouvés.');
          }

          const hashedPin = await this.hashCredentials(pin);
          await this.prisma.credential.update({
            where: { userId },
            data: { pinHash: hashedPin, lastPinChangeAt: new Date() },
          });

          await this.prisma.auditLog.create({
            data: {
              userId: userId,
              action: AuditAction.LOGIN,
              resourceType: AuditResource.USER,
              status: AuditStatus.SUCCESS,
              comment: 'Code PIN créé avec succès',
              ipAddress,
            },
          });

          return { message: 'PIN configuré avec succès.' };
        } catch (error) {
          await this.prisma.auditLog.create({
            data: {
              userId: userId,
              action: AuditAction.LOGIN,
              resourceType: AuditResource.USER,
              status: AuditStatus.FAILURE,
              comment: `Erreur lors de la configuration du PIN : ${error.message}`,
              ipAddress,
            },
          });
          throw error;
        }
      }

      async login(
  loginData: LoginUserDto,
  ipAddress: string,
): Promise<LoginResponseDto> {
  let userId: string | null = null;

  try {
    // 1. Récupérer l'utilisateur avec ses credentials et rôles
    const user = await this.prisma.user.findUnique({
      where: { email: loginData.email },
      include: {
        credentials: true,
        roles: {
          include: {
            role: { include: { permissions: { include: { permission: true } } } },
          },
        },
        admin: { include: { department: true } },
        agent: true,
      },
    });

    if (!user || !user.credentials)
      throw new UnauthorizedException('Email ou mot de passe incorrect.');

    userId = user.id;

    // 2. Vérification du mot de passe
    const isPasswordMatching = await bcrypt.compare(
      loginData.password,
      user.credentials.passwordHash,
    );
    if (!isPasswordMatching)
      throw new UnauthorizedException('Email ou mot de passe incorrect.');

    // 3. Vérifier que le compte est activé
    if (!user.isVerified)
      throw new UnauthorizedException('Compte non vérifié.');

    // 4. Extraire les permissions (optionnel, peut être utilisé pour le JWT)
    const permissions =
      user.roles?.flatMap((userRole) =>
        userRole.role.permissions.map(
          (p) => `${p.permission.ressource}.${p.permission.action}`,
        ),
      ) || [];

    const payload: any = {
      sub: user.id,
      username: user.matricule,
      typeUtilisateur: user.typeUtilisateur,
      permissions,
    };

    if (user.typeUtilisateur === 'admin') {
      if (!user.admin || !user.admin.department)
        throw new UnauthorizedException("Données d'administrateur manquantes.");
      payload.department = user.admin.department.name;
    }

    // 5. Audit log succès
    await this.prisma.auditLog.create({
      data: {
        userId: user.id,
        action: AuditAction.LOGIN,
        resourceType: AuditResource.USER,
        status: AuditStatus.SUCCESS,
        comment: 'Connexion réussie',
        ipAddress,
      },
    });

    // 6. Génération des tokens
    const accessToken = this.jwtService.signAccessToken(payload);
    const refreshToken = this.jwtService.signRefreshToken(payload);
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 12);

    // 7. Révoquer anciens tokens et stocker le nouveau
    await this.prisma.$transaction([
      this.prisma.refreshToken.updateMany({
        where: { userId: user.id, isRevoked: false },
        data: { isRevoked: true },
      }),
      this.prisma.refreshToken.create({
        data: {
          token: hashedRefreshToken,
          userId: user.id,
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 jours
        },
      }),
    ]);

    // 8. Retourner le DTO
    const responseDto: LoginResponseDto = {
      id: user.id,
      email: user.email,
      accessToken,
    };

    return responseDto;

  } catch (e) {
    // Audit log échec
    if (userId) {
      await this.prisma.auditLog.create({
        data: {
          userId,
          action: AuditAction.LOGIN,
          resourceType: AuditResource.USER,
          status: AuditStatus.FAILURE,
          comment: `Échec de connexion depuis IP ${ipAddress}: ${e.message}`,
          ipAddress,
        },
      });
    }
    throw e;
  }
}

        async refreshTokens(
        refreshToken: string,
        ipAddress: string,
      ): Promise<{ accessToken: string; refreshToken: string }> {
        let userId: string | null = null;

        try {
          // Vérifier et décoder le refresh token
          const payload = this.jwtService.verifyRefreshToken(refreshToken);
          userId = payload.sub;

          // Récupérer tous les tokens valides de l'utilisateur
          const storedTokens = await this.prisma.refreshToken.findMany({
            where: { userId: payload.sub, isRevoked: false },
          });

          // Comparer le token reçu avec les hash stockés
          const storedToken = storedTokens.find((t) =>
            bcrypt.compareSync(refreshToken, t.token)
          );

          if (!storedToken || storedToken.expiresAt < new Date()) {
            throw new UnauthorizedException('Refresh token invalide ou expiré.');
          }

          // Récupérer l'utilisateur avec rôles et permissions
          const user = await this.prisma.user.findUnique({
            where: { id: payload.sub },
            include: {
              roles: {
                include: {
                  role: { include: { permissions: { include: { permission: true } } } },
                },
              },
            },
          });
          if (!user) throw new UnauthorizedException('Utilisateur non trouvé.');

          const permissions =
            user.roles?.flatMap((userRole) =>
              userRole.role.permissions.map(
                (p) => `${p.permission.ressource}.${p.permission.action}`,
              ),
            ) || [];

          // Nouveau payload pour les tokens
          const newPayload = {
            sub: user.id,
            username: user.matricule,
            typeUtilisateur: user.typeUtilisateur,
            permissions,
          };

          // Générer les nouveaux tokens
          const newAccessToken = this.jwtService.signAccessToken(newPayload);
          const newRefreshToken = this.jwtService.signRefreshToken(newPayload);

          // Récupérer l'expiration depuis .env et convertir en ms
          const refreshExpiration = ms(this.configService.get<string>('JWT_REFRESH_EXPIRATION'));

          // Révoquer l'ancien token et stocker le nouveau hash dans une transaction
          await this.prisma.$transaction([
            this.prisma.refreshToken.update({
              where: { id: storedToken.id },
              data: { isRevoked: true },
            }),
            this.prisma.refreshToken.create({
              data: {
                token: await bcrypt.hash(newRefreshToken, 12),
                userId: user.id,
                expiresAt: new Date(Date.now() + refreshExpiration),
              },
            }),
          ]);

          // Audit log succès
          await this.prisma.auditLog.create({
            data: {
              userId: user.id,
              action: AuditAction.REFRESH_TOKEN,
              resourceType: AuditResource.USER,
              status: AuditStatus.SUCCESS,
              comment: `Refresh token régénéré depuis IP ${ipAddress}`,
              ipAddress,
            },
          });

          return { accessToken: newAccessToken, refreshToken: newRefreshToken };
        } catch (e) {
          // Audit log échec
          if (userId) {
            await this.prisma.auditLog.create({
              data: {
                userId,
                action: AuditAction.REFRESH_TOKEN,
                resourceType: AuditResource.USER,
                status: AuditStatus.FAILURE,
                comment: `Échec du refresh token depuis IP ${ipAddress}: ${e.message}`,
                ipAddress,
              },
            });
          }

          throw new UnauthorizedException('Refresh token invalide.');
        }
      }
}