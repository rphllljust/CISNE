import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  ParseUUIDPipe,
  Query,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Res
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { Roles } from '../../../../common/decorators/roles.decorator';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import {
  CancelInvoiceDto,
  EmitInvoiceDto,
  ListInvoicesQueryDto,
  SendInvoiceEmailDto,
  UploadInvoiceAttachmentDto
} from '../../application/dto/invoices.dto';
import { InvoicesService } from '../../application/services/invoices.service';

@ApiTags('Invoices')
@ApiBearerAuth()
@Controller('invoices')
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Post('emit')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'ATTENDANT')
  @ApiOperation({ summary: 'Emite nota para OS concluida' })
  async emit(
    @Body() dto: EmitInvoiceDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.invoicesService.emit(dto, actor);
  }

  @Get()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista notas com filtros e paginacao' })
  async findAll(@Query() query: ListInvoicesQueryDto): Promise<unknown> {
    return this.invoicesService.findAll(query);
  }

  @Get('summary')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Resumo executivo das notas fiscais' })
  async summary(@Query() query: ListInvoicesQueryDto): Promise<unknown> {
    return this.invoicesService.summary(query);
  }

  @Get('reports')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Relatorios consolidados das notas fiscais' })
  async reports(@Query() query: ListInvoicesQueryDto): Promise<unknown> {
    return this.invoicesService.reports(query);
  }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Busca detalhe de nota por id' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.invoicesService.findById(id);
  }

  @Post(':id/cancel')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Cancela nota emitida' })
  async cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelInvoiceDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.invoicesService.cancel(id, dto, actor);
  }

  @Post(':id/attachments/upload')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 25 * 1024 * 1024
      }
    })
  )
  @ApiOperation({ summary: 'Faz upload de anexo para a nota fiscal' })
  async uploadAttachment(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: { originalname: string; mimetype: string; size: number; buffer: Buffer } | undefined,
    @Body() dto: UploadInvoiceAttachmentDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    if (!file) {
      throw new BadRequestException('Arquivo nao informado');
    }

    return this.invoicesService.uploadAttachment(id, file, actor, dto.category);
  }

  @Get(':id/attachments')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista anexos da nota fiscal' })
  async listAttachments(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.invoicesService.listAttachments(id);
  }

  @Get(':id/pdf')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Gera e retorna o PDF da nota fiscal' })
  async downloadPdf(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response
  ): Promise<Buffer> {
    const { buffer, filename } = await this.invoicesService.generatePdf(id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return buffer;
  }

  @Get(':id/xml')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Gera e retorna o XML da NFS-e vinculada' })
  async downloadXml(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response
  ): Promise<string> {
    const { xml, filename } = await this.invoicesService.generateXml(id);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return xml;
  }

  @Post(':id/email')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Envia a nota por e-mail com anexos opcionais' })
  async sendByEmail(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SendInvoiceEmailDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.invoicesService.sendByEmail(id, dto, actor);
  }
}
