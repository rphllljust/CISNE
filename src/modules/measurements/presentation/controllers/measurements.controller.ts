import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { Roles } from '../../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../../common/guards/roles.guard';
import { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import { MeasurementsService } from '../../application/services/measurements.service';
import {
  CreateMeasurementDto,
  ApproveMeasurementDto,
  ApprovePartialMeasurementDto,
  RejectMeasurementDto,
} from '../dto/create-measurement.dto';

@ApiTags('Medições')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('measurements')
export class MeasurementsController {
  constructor(private measurementsService: MeasurementsService) {}

  @Get()
  @Roles('ADMIN', 'MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Listar medições' })
  async list(@Query('contractId') contractId?: string) {
    return this.measurementsService.findAll(contractId);
  }

  @Get(':id')
  @Roles('ADMIN', 'MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Obter detalhe da medição' })
  async findOne(@Param('id') id: string) {
    return this.measurementsService.findOne(id);
  }

  @Post()
  @Roles('ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar nova medição' })
  async create(
    @Query('contractId') contractId: string,
    @Body() dto: CreateMeasurementDto,
    @CurrentUser() actor: JwtUserPayload
  ) {
    return this.measurementsService.create(contractId, dto, actor.sub);
  }

  @Post(':id/send')
  @Roles('ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Enviar medição para cliente' })
  async send(
    @Param('id') id: string,
    @CurrentUser() actor: JwtUserPayload
  ) {
    return this.measurementsService.send(id, actor.sub);
  }

  @Post(':id/approve')
  @Roles('ADMIN', 'MANAGER', 'CLIENT')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Aprovar medição (total)' })
  async approve(
    @Param('id') id: string,
    @Body() dto: ApproveMeasurementDto,
    @CurrentUser() actor: JwtUserPayload
  ) {
    return this.measurementsService.approve(id, dto, actor.sub);
  }

  @Post(':id/approve-partial')
  @Roles('ADMIN', 'MANAGER', 'CLIENT')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Aprovar medição (parcial com glosa)' })
  async approvePartial(
    @Param('id') id: string,
    @Body() dto: ApprovePartialMeasurementDto,
    @CurrentUser() actor: JwtUserPayload
  ) {
    return this.measurementsService.approvePartial(id, dto, actor.sub);
  }

  @Post(':id/reject')
  @Roles('ADMIN', 'MANAGER', 'CLIENT')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rejeitar medição' })
  async reject(
    @Param('id') id: string,
    @Body() dto: RejectMeasurementDto,
    @CurrentUser() actor: JwtUserPayload
  ) {
    return this.measurementsService.reject(id, dto, actor.sub);
  }

  @Post(':id/invoice')
  @Roles('ADMIN', 'MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Gerar fatura da medição' })
  async invoice(
    @Param('id') id: string,
    @CurrentUser() actor: JwtUserPayload
  ) {
    return this.measurementsService.invoice(id, actor.sub);
  }
}
