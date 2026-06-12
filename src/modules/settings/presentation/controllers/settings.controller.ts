import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { Roles } from '../../../../common/decorators/roles.decorator';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import {
  CreateReferenceDataDto,
  CreateReferenceDataTypeDto,
  ListReferenceDataQueryDto,
  UpdateIntegrationSettingDto,
  UpdateReferenceDataDto,
  UpdateReferenceDataTypeDto,
  UpdateRolePermissionsDto,
  UpdateSettingsDto
} from '../../application/dto/settings.dto';
import { SettingsService } from '../../application/services/settings.service';

@ApiTags('Settings')
@ApiBearerAuth()
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Carrega a visao consolidada das configuracoes da plataforma' })
  async getOverview(): Promise<unknown> {
    return this.settingsService.getOverview();
  }

  @Get('export')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Exporta as configuracoes da plataforma' })
  async exportSettings(): Promise<unknown> {
    return this.settingsService.exportSettings();
  }

  @Put()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualiza configuracoes da plataforma' })
  async updateSettings(
    @Body() dto: UpdateSettingsDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.settingsService.updateSettings(dto, actor);
  }

  @Post('restore-defaults')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Restaura valores padrao da plataforma' })
  async restoreDefaults(
    @Body('reason') reason: string,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.settingsService.restoreDefaults(actor, reason);
  }

  @Get('reference-data-types')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Lista tipos de dados de referencia' })
  async listReferenceDataTypes(): Promise<unknown> {
    return this.settingsService.listReferenceDataTypes();
  }

  @Post('reference-data-types')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Cria tipo de dado de referencia' })
  async createReferenceDataType(
    @Body() dto: CreateReferenceDataTypeDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.settingsService.createReferenceDataType(dto, actor);
  }

  @Patch('reference-data-types/:id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualiza tipo de dado de referencia' })
  async updateReferenceDataType(
    @Param('id') id: string,
    @Body() dto: UpdateReferenceDataTypeDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.settingsService.updateReferenceDataType(id, dto, actor);
  }

  @Get('reference-data')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Lista dados de referencia' })
  async listReferenceData(@Query() query: ListReferenceDataQueryDto): Promise<unknown> {
    return this.settingsService.listReferenceData(query);
  }

  @Post('reference-data')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Cria dado de referencia' })
  async createReferenceData(
    @Body() dto: CreateReferenceDataDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.settingsService.createReferenceData(dto, actor);
  }

  @Patch('reference-data/:id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualiza dado de referencia' })
  async updateReferenceData(
    @Param('id') id: string,
    @Body() dto: UpdateReferenceDataDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.settingsService.updateReferenceData(id, dto, actor);
  }

  @Get('access-control')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Lista perfis e permissoes' })
  async getAccessControl(): Promise<unknown> {
    return this.settingsService.getAccessControl();
  }

  @Put('access-control/roles/:roleId')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Atualiza permissoes de um perfil' })
  async updateRolePermissions(
    @Param('roleId') roleId: string,
    @Body() dto: UpdateRolePermissionsDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.settingsService.updateRolePermissions(roleId, dto, actor);
  }

  @Get('integrations')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Lista configuracoes de integracao' })
  async listIntegrations(): Promise<unknown> {
    return this.settingsService.listIntegrations();
  }

  @Patch('integrations/:id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualiza integracao' })
  async updateIntegration(
    @Param('id') id: string,
    @Body() dto: UpdateIntegrationSettingDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.settingsService.updateIntegration(id, dto, actor);
  }

  @Post('integrations/:id/test')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Testa integracao' })
  async testIntegration(
    @Param('id') id: string,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.settingsService.testIntegration(id, actor);
  }
}
