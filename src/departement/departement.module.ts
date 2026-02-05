import { Module } from '@nestjs/common';
import { DepartmentController } from './departement.controller';
import { DepartementService } from './departement.service';
import { AuditModule } from 'src/audit/audit.module';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports:[PrismaModule,AuditModule],
  controllers: [DepartmentController],
  providers: [DepartementService]
})
export class DepartementModule {}
