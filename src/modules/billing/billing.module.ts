import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';

import { RecurringBillingService } from './application/services/recurring-billing.service';

import { AuditModule } from '@/modules/audit/audit.module';
import { NfseModule } from '@/modules/nfse/nfse.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    NfseModule,
    AuditModule
  ],
  providers: [RecurringBillingService],
  exports: [RecurringBillingService]
})
export class BillingModule {}
