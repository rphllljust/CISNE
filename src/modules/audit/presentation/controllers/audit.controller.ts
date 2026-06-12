import {
  Controller,
  Get,
  Header,
  Param,
  Query
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { Roles } from '../../../../common/decorators/roles.decorator';
import { ListAuditLogsQueryDto } from '../../application/dto/list-audit-logs-query.dto';
import { ListLoginHistoryQueryDto } from '../../application/dto/list-login-history-query.dto';
import { AuditService } from '../../application/services/audit.service';

@ApiTags('Audit')
@ApiBearerAuth()
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Lista logs de auditoria com paginacao' })
  async findAuditLogs(@Query() query: ListAuditLogsQueryDto): Promise<unknown> {
    return this.auditService.findAuditLogs(query);
  }

  @Get('summary')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Resumo consolidado da trilha de auditoria' })
  async summarizeAuditLogs(@Query() query: ListAuditLogsQueryDto): Promise<unknown> {
    return this.auditService.summarizeAuditLogs(query);
  }

  @Get(['export', 'export.csv'])
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="audit-logs.csv"')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Exporta a trilha de auditoria em CSV' })
  async exportAuditLogsCsv(@Query() query: ListAuditLogsQueryDto): Promise<string> {
    return this.auditService.exportAuditLogsCsv(query);
  }

  @Get('login-history')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Lista historico de login e atividades criticas de autenticacao' })
  async findLoginHistory(@Query() query: ListLoginHistoryQueryDto): Promise<unknown> {
    return this.auditService.findLoginHistory(query);
  }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Detalha um evento de auditoria' })
  async findAuditLogById(@Param('id') id: string): Promise<unknown> {
    return this.auditService.findAuditLogById(id);
  }
}
