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
import { CreateDriverDto, UpdateDriverDto } from '../dto/create-driver.dto';

@ApiTags('Motoristas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('drivers')
export class DriversController {
  constructor(private prisma: PrismaService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Listar motoristas' })
  async list(@Query('status') status?: string) {
    return this.prisma.driver.findMany({
      where: status ? { status: status as any } : {},
      orderBy: { createdAt: 'desc' },
    });
  }

  @Get('available')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Listar motoristas disponíveis' })
  async getAvailable() {
    const now = new Date();
    return this.prisma.driver.findMany({
      where: {
        status: 'DISPONIVEL',
        ativo: true,
        cnhVencimentoEm: { gt: now },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Obter detalhe do motorista' })
  async findOne(@Param('id') id: string) {
    return this.prisma.driver.findUnique({
      where: { id },
    });
  }

  @Post()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar motorista' })
  async create(@Body() dto: CreateDriverDto) {
    return this.prisma.driver.create({
      data: {
        ...dto,
        cnhVencimentoEm: new Date(dto.cnhVencimentoEm),
        dataContratacao: new Date(dto.dataContratacao),
        status: 'DISPONIVEL',
        ativo: true,
      },
    });
  }

  @Put(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualizar motorista' })
  async update(@Param('id') id: string, @Body() dto: UpdateDriverDto) {
    return this.prisma.driver.update({
      where: { id },
      data: dto,
    });
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar motorista' })
  async delete(@Param('id') id: string) {
    await this.prisma.driver.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
