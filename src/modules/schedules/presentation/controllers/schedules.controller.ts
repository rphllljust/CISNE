import { Controller, Get, Param, Patch, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { Roles } from '../../../../common/decorators/roles.decorator';
import { ListSchedulesQueryDto } from '../../application/dto/list-schedules-query.dto';
import { SchedulesService } from '../../application/services/schedules.service';

@ApiTags('Schedules')
@ApiBearerAuth()
@Controller('schedules')
export class SchedulesController {
  constructor(private readonly schedulesService: SchedulesService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'TECHNICIAN', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista agendamentos operacionais com filtros de janela, equipe e tecnico' })
  async findAll(@Query() query: ListSchedulesQueryDto): Promise<unknown> {
    return this.schedulesService.list(query);
  }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'TECHNICIAN', 'ATTENDANT')
  @ApiOperation({ summary: 'Detalha um agendamento operacional' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.schedulesService.findById(id);
  }

  @Patch(':id/confirm')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'TECHNICIAN', 'ATTENDANT')
  @ApiOperation({ summary: 'Confirma um agendamento operacional' })
  async confirm(@Param('id', ParseUUIDPipe) id: string): Promise<{ message: string }> {
    return this.schedulesService.confirm(id);
  }
}
