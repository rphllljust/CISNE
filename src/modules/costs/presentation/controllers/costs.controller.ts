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
import { CostsService } from '../../application/services/costs.service';
import { CreateCostDto, UpdateCostDto } from '../dto/create-cost.dto';

@ApiTags('Custos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('costs')
export class CostsController {
  constructor(private costsService: CostsService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Listar custos' })
  async list(
    @Query('serviceOrderId') serviceOrderId?: string,
    @Query('contractId') contractId?: string,
    @Query('vehicleId') vehicleId?: string,
    @Query('driverId') driverId?: string
  ) {
    return this.costsService.findAll(
      serviceOrderId,
      contractId,
      vehicleId,
      driverId
    );
  }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Obter detalhe do custo' })
  async findOne(@Param('id') id: string) {
    return this.costsService.findOne(id);
  }

  @Post()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Registrar custo' })
  async create(@Body() dto: CreateCostDto) {
    return this.costsService.create(dto);
  }

  @Put(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualizar custo' })
  async update(@Param('id') id: string, @Body() dto: UpdateCostDto) {
    return this.costsService.update(id, dto);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar custo' })
  async delete(@Param('id') id: string) {
    await this.costsService.delete(id);
  }

  // ===========================================================================
  // RELATÓRIOS
  // ===========================================================================

  @Get('report/by-service-order/:serviceOrderId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Total de custos por OS' })
  async getTotalByServiceOrder(@Param('serviceOrderId') serviceOrderId: string) {
    const total = await this.costsService.getTotalByServiceOrder(serviceOrderId);
    return { serviceOrderId, total };
  }

  @Get('report/by-contract/:contractId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Total de custos por contrato' })
  async getTotalByContract(@Param('contractId') contractId: string) {
    const total = await this.costsService.getTotalByContract(contractId);
    return { contractId, total };
  }

  @Get('report/by-vehicle/:vehicleId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Total de custos por veículo' })
  async getTotalByVehicle(@Param('vehicleId') vehicleId: string) {
    const total = await this.costsService.getTotalByVehicle(vehicleId);
    return { vehicleId, total };
  }

  @Get('report/by-driver/:driverId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Total de custos por motorista' })
  async getTotalByDriver(@Param('driverId') driverId: string) {
    const total = await this.costsService.getTotalByDriver(driverId);
    return { driverId, total };
  }
}
