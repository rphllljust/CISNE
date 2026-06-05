import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
  Query
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CancelarNfseDto, EmitirNfseDto } from '../../application/dto/emitir-nfse.dto';
import { NfseService } from '../../application/services/nfse.service';

import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import type { JwtUserPayload } from '@/modules/auth/domain/interfaces/jwt-user-payload.interface';

@ApiTags('NFS-e (Nota Fiscal de Servico Eletronica)')
@ApiBearerAuth()
@Controller('nfse')
export class NfseController {
  constructor(private readonly nfseService: NfseService) {}

  @Post('emitir')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'FINANCIAL_MANAGER')
  @ApiOperation({
    summary: 'Emitir NFS-e automaticamente',
    description: 'Cria e emite NFS-e quando SO e finalizada. Integra com SEFAZ, valida com certificado A1.'
  })
  async emitirNfse(
    @Body() dto: EmitirNfseDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.nfseService.emitirNfseComSo(
      dto.serviceOrderId,
      dto.invoiceId,
      actor
    );
  }

  @Get('consultar/:nfseId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'FINANCIAL_MANAGER', 'ATTENDANT')
  @ApiOperation({
    summary: 'Consultar status na SEFAZ',
    description: 'Verifica status atual da NFS-e no webservice da SEFAZ'
  })
  async consultarStatus(
    @Param('nfseId', ParseUUIDPipe) nfseId: string
  ): Promise<unknown> {
    return this.nfseService.consultarStatusNfse(nfseId);
  }

  @Delete(':nfseId')
  @Roles('SUPER_ADMIN', 'FINANCIAL_MANAGER')
  @ApiOperation({
    summary: 'Cancelar NFS-e',
    description: 'Cancela NFS-e na SEFAZ. Operacao irreversivel.'
  })
  async cancelarNfse(
    @Param('nfseId', ParseUUIDPipe) nfseId: string,
    @Query() query: CancelarNfseDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.nfseService.cancelarNfse(nfseId, query.motivo, actor);
  }
}
