import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

import { Roles } from '../../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../../common/guards/roles.guard';
import { BusinessRulesService } from '../../../../common/services/business-rules.service';
import { ContractServicesService } from '../../application/services/contract-services.service';
import { ContractsService } from '../../application/services/contracts.service';
import { CreateContractServiceDto } from '../dto/create-contract-service.dto';

@ApiTags('Contratos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('contracts')
export class ContractsController {
  constructor(
    private contractsService: ContractsService,
    private contractServicesService: ContractServicesService,
    private businessRules: BusinessRulesService
  ) {}

  // ===========================================================================
  // CONTRATOS
  // ===========================================================================

  @Get()
  @ApiOperation({ summary: 'Listar contratos' })
  async list() {
    return this.contractsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obter detalhe do contrato' })
  async findOne(@Param('id') id: string) {
    return this.contractsService.findOne(id);
  }

  @Post()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Criar novo contrato' })
  async create(@Body() dto: any) {
    return this.contractsService.create(dto);
  }

  @Put(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualizar contrato' })
  async update(@Param('id') id: string, @Body() dto: any) {
    return this.contractsService.update(id, dto);
  }

  // ===========================================================================
  // ATIVAÇÃO/FINALIZAÇÃO DE CONTRATO
  // ===========================================================================

  @Post(':id/activate')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ativar contrato' })
  async activate(@Param('id') id: string) {
    const contract = await this.contractsService.findOne(id);

    if (contract.status === 'ACTIVE') {
      throw new BadRequestException('Contrato já está ativo');
    }

    // Validar que tem serviços contratados
    await this.businessRules.validateContractHasServices(id);

    return this.contractsService.updateStatus(id, 'ACTIVE');
  }

  @Post(':id/finish')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Finalizar contrato' })
  async finish(@Param('id') id: string) {
    const contract = await this.contractsService.findOne(id);

    if (contract.status === 'EXPIRED') {
      throw new BadRequestException('Contrato já está expirado');
    }

    return this.contractsService.updateStatus(id, 'EXPIRED');
  }

  // ===========================================================================
  // SERVIÇOS CONTRATADOS
  // ===========================================================================

  @Get(':contractId/services')
  @ApiOperation({ summary: 'Listar serviços do contrato' })
  async getServices(@Param('contractId') contractId: string) {
    return this.contractServicesService.findByContract(contractId);
  }

  @Post(':contractId/services')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Adicionar serviço ao contrato' })
  async addService(
    @Param('contractId') contractId: string,
    @Body() dto: CreateContractServiceDto
  ) {
    return this.contractServicesService.create(contractId, dto);
  }

  @Put('services/:id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualizar serviço contratado' })
  async updateService(@Param('id') id: string, @Body() dto: any) {
    return this.contractServicesService.update(id, dto);
  }

  @Delete('services/:id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remover serviço contratado' })
  async deleteService(@Param('id') id: string) {
    await this.contractServicesService.delete(id);
    return { message: 'Serviço removido com sucesso' };
  }

  // ===========================================================================
  // ANÁLISES
  // ===========================================================================

  @Get(':id/profitability')
  @ApiOperation({ summary: 'Calcular rentabilidade do contrato' })
  async getProfitability(@Param('id') id: string) {
    const contract = await this.contractsService.findOne(id);

    // TODO: Implementar cálculo de lucro do contrato
    // Será feito quando implementar modelo de Measurement
    return {
      contractId: id,
      totalValue: contract.monthlyValue,
      totalCost: 0, // Será calculado de Measurements
      profit: 0,
      margin: 0,
    };
  }
}
