import { Module } from '@nestjs/common';

import { PrismaModule } from '../../infrastructure/prisma/prisma.module';

import { GlossService } from './application/services/gloss.service';
import { GlossController } from './presentation/controllers/gloss.controller';

@Module({
  imports: [PrismaModule],
  controllers: [GlossController],
  providers: [GlossService],
  exports: [GlossService]
})
export class GlossModule {}
