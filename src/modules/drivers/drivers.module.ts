import { Module } from '@nestjs/common';

import { PrismaModule } from '../../infrastructure/prisma/prisma.module';

import { DriversController } from './presentation/controllers/drivers.controller';

@Module({
  imports: [PrismaModule],
  controllers: [DriversController]
})
export class DriversModule {}
