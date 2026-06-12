import { Module } from '@nestjs/common';

import { PrismaModule } from '../../infrastructure/prisma/prisma.module';

import { CostsService } from './application/services/costs.service';
import { CostsController } from './presentation/controllers/costs.controller';

@Module({
  imports: [PrismaModule],
  controllers: [CostsController],
  providers: [CostsService],
  exports: [CostsService]
})
export class CostsModule {}
