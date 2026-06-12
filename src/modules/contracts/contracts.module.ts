import { Module } from '@nestjs/common';

import { BusinessRulesService } from '../../common/services/business-rules.service';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';

import { ContractServicesService } from './application/services/contract-services.service';
import { ContractsService } from './application/services/contracts.service';
import { ContractsController } from './presentation/controllers/contracts.controller';

@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [ContractsController],
  providers: [ContractsService, ContractServicesService, BusinessRulesService],
  exports: [ContractsService, ContractServicesService]
})
export class ContractsModule {}
