import { Global, Module } from '@nestjs/common';

import { AuditRequestContextService } from './application/services/audit-request-context.service';
import { AuditService } from './application/services/audit.service';
import { AuditController } from './presentation/controllers/audit.controller';

@Global()
@Module({
  controllers: [AuditController],
  providers: [AuditService, AuditRequestContextService],
  exports: [AuditService, AuditRequestContextService]
})
export class AuditModule {}
