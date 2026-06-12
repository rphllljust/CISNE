import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

import { Roles } from '../../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../../common/guards/roles.guard';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { CreateVehicleDto, UpdateVehicleDto } from '../dto/create-vehicle.dto';

@ApiTags('Veículos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('vehicles')
export class VehiclesController {
  constructor(private prisma: PrismaService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Listar veículos' })
  async list(@Query('status') status?: string) {
    return this.prisma.vehicle.findMany({
      where: status ? { status: status as any } : {},
      orderBy: { createdAt: 'desc' },
    });
  }

  @Get('available')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Listar veículos disponíveis' })
  async getAvailable() {
    return this.prisma.vehicle.findMany({
      where: { status: 'DISPONIVEL', ativo: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Obter detalhe do veículo' })
  async findOne(@Param('id') id: string) {
    return this.prisma.vehicle.findUnique({
      where: { id },
    });
  }

  @Post()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar veículo' })
  async create(@Body() dto: CreateVehicleDto) {
    return this.prisma.vehicle.create({
      data: {
        ...dto,
        status: 'DISPONIVEL',
        ativo: true,
      },
    });
  }

  @Put(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualizar veículo' })
  async update(@Param('id') id: string, @Body() dto: UpdateVehicleDto) {
    return this.prisma.vehicle.update({
      where: { id },
      data: dto,
    });
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar veículo' })
  async delete(@Param('id') id: string) {
    await this.prisma.vehicle.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
