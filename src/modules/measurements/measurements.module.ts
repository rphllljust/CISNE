import { Module } from '@nestjs/common';

import { BusinessRulesService } from '../../common/services/business-rules.service';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';

import { MeasurementsService } from './application/services/measurements.service';
import { MeasurementsController } from './presentation/controllers/measurements.controller';

@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [MeasurementsController],
  providers: [MeasurementsService, BusinessRulesService],
  exports: [MeasurementsService]
})
export class MeasurementsModule {}
