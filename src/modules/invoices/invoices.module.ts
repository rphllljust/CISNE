import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';

import { InvoicesService } from './application/services/invoices.service';
import { InvoicesController } from './presentation/controllers/invoices.controller';

@Module({
  imports: [AuthModule],
  controllers: [InvoicesController],
  providers: [InvoicesService],
  exports: [InvoicesService]
})
export class InvoicesModule {}
