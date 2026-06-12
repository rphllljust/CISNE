import { Module } from '@nestjs/common';

import { AuditModule } from '../audit/audit.module';

import { SettingsService } from './application/services/settings.service';
import { SettingsController } from './presentation/controllers/settings.controller';

@Module({
  imports: [AuditModule],
  controllers: [SettingsController],
  providers: [SettingsService],
  exports: [SettingsService]
})
export class SettingsModule {}
