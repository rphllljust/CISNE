import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { Roles } from '../../../../common/decorators/roles.decorator';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import {
  CreateChangeRequestDto,
  CreateProblemActionPlanDto,
  CreateProblemAttachmentDto,
  CreateProblemCommentDto,
  CreateProblemIncidentDto,
  CreateProblemRecordDto,
  CreateProblemRiskDto,
  ItsmMetricsQueryDto,
  ListChangeRequestsQueryDto,
  ListProblemRecordsQueryDto,
  UpdateChangeRequestDto,
  UpdateProblemActionPlanDto,
  UpdateProblemRecordDto
} from '../../application/dto/itsm.dto';
import { ItsmService } from '../../application/services/itsm.service';

@ApiTags('ITSM')
@ApiBearerAuth()
@Controller('itsm')
export class ItsmController {
  constructor(private readonly itsmService: ItsmService) {}

  @Post('problems')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Registra problema (RCA/known error)' })
  async createProblem(@Body() dto: CreateProblemRecordDto, @CurrentUser() actor: JwtUserPayload): Promise<unknown> {
    return this.itsmService.createProblem(dto, actor);
  }

  @Get('problems')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista problemas com filtros operacionais' })
  async listProblems(@Query() query: ListProblemRecordsQueryDto): Promise<unknown> {
    if (!query.page || query.page < 1) query.page = 1;
    if (!query.limit || query.limit < 1 || query.limit > 100) query.limit = 20;
    return this.itsmService.listProblems(query);
  }

  @Get('problems/:id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Detalha problema' })
  async findProblemById(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.itsmService.findProblemById(id);
  }

  @Get('problems/:id/timeline')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Linha do tempo consolidada do problema' })
  async listProblemTimeline(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.itsmService.listProblemTimeline(id);
  }

  @Patch('problems/:id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Atualiza problema e progresso de RCA' })
  async updateProblem(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProblemRecordDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.itsmService.updateProblem(id, dto, actor);
  }

  @Get('problems/:id/comments')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista comentarios do problema' })
  async listProblemComments(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.itsmService.listProblemComments(id);
  }

  @Post('problems/:id/comments')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Adiciona comentario ao problema' })
  async addProblemComment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateProblemCommentDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.itsmService.addProblemComment(id, dto, actor);
  }

  @Get('problems/:id/attachments')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista anexos do problema' })
  async listProblemAttachments(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.itsmService.listProblemAttachments(id);
  }

  @Post('problems/:id/attachments/upload')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 50 * 1024 * 1024
      }
    })
  )
  @ApiOperation({ summary: 'Faz upload binario de anexo do problema' })
  async uploadProblemAttachment(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: { originalname: string; mimetype: string; size: number; buffer: Buffer } | undefined,
    @Body() dto: CreateProblemAttachmentDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    if (!file) {
      throw new BadRequestException('Arquivo nao informado');
    }

    return this.itsmService.uploadProblemAttachment(id, file, actor, dto);
  }

  @Get('problems/:id/incidents')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista incidentes vinculados ao problema' })
  async listProblemIncidents(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.itsmService.listProblemIncidents(id);
  }

  @Post('problems/:id/incidents')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Vincula incidente ao problema' })
  async addProblemIncident(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateProblemIncidentDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.itsmService.addProblemIncident(id, dto, actor);
  }

  @Get('problems/:id/actions')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista planos de acao do problema' })
  async listProblemActions(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.itsmService.listProblemActions(id);
  }

  @Post('problems/:id/actions')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Cria plano de acao do problema' })
  async addProblemAction(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateProblemActionPlanDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.itsmService.addProblemAction(id, dto, actor);
  }

  @Patch('problems/:id/actions/:actionId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Atualiza plano de acao do problema' })
  async updateProblemAction(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('actionId', ParseUUIDPipe) actionId: string,
    @Body() dto: UpdateProblemActionPlanDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.itsmService.updateProblemAction(id, actionId, dto, actor);
  }

  @Get('problems/:id/risks')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista riscos do problema' })
  async listProblemRisks(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.itsmService.listProblemRisks(id);
  }

  @Post('problems/:id/risks')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Registra risco do problema' })
  async addProblemRisk(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateProblemRiskDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.itsmService.addProblemRisk(id, dto, actor);
  }

  @Post('changes')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Registra requisicao de mudanca' })
  async createChange(@Body() dto: CreateChangeRequestDto, @CurrentUser() actor: JwtUserPayload): Promise<unknown> {
    return this.itsmService.createChange(dto, actor);
  }

  @Get('changes')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista mudancas com filtros' })
  async listChanges(@Query() query: ListChangeRequestsQueryDto): Promise<unknown> {
    if (!query.page || query.page < 1) query.page = 1;
    if (!query.limit || query.limit < 1 || query.limit > 100) query.limit = 20;
    return this.itsmService.listChanges(query);
  }

  @Get('changes/:id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Detalha mudanca' })
  async findChangeById(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.itsmService.findChangeById(id);
  }

  @Patch('changes/:id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Atualiza mudanca (aprovacao, execucao, review)' })
  async updateChange(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateChangeRequestDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.itsmService.updateChange(id, dto, actor);
  }

  @Get('metrics')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Indicadores consolidados de problemas e mudancas' })
  async metrics(@Query() query: ItsmMetricsQueryDto): Promise<unknown> {
    return this.itsmService.metrics(query);
  }
}
