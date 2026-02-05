import { SetMetadata } from '@nestjs/common';
import { TypeUtilisateur } from '@prisma/client';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: TypeUtilisateur[]) => SetMetadata(ROLES_KEY, roles);
// Utilisation : @Roles(TypeUtilisateur.ADMIN, TypeUtilisateur.USER)