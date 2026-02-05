import { Module } from '@nestjs/common';
import { PermissionsController } from './permissions.controller';
import { PermissionsService } from './permissions.service';
import { JwtCustomModule } from 'src/jwt/jwt.module';
import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';

@Module({
  imports: [JwtCustomModule],
  controllers: [PermissionsController, RolesController],
  providers: [PermissionsService, RolesService],
})
export class RbacModule {}
