import { Module } from '@nestjs/common';

import { PrismaModule } from '../../infrastructure/prisma/prisma.module';

import { VehiclesController } from './presentation/controllers/vehicles.controller';

@Module({
  imports: [PrismaModule],
  controllers: [VehiclesController]
})
export class VehiclesModule {}
