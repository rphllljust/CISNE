import { ApiProperty } from '@nestjs/swagger';
import {
  IsUUID,
  IsString,
  MinLength,
  MaxLength,
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsDate,
  IsEmail,
} from 'class-validator';

// Fluxo antigo: emitir a partir de SO + Invoice
export class EmitirNfseDto {
  @ApiProperty({ description: 'ID da Ordem de Servico' })
  @IsUUID('4', { message: 'serviceOrderId deve ser um UUID valido' })
  serviceOrderId!: string;

  @ApiProperty({ description: 'ID da Invoice' })
  @IsUUID('4', { message: 'invoiceId deve ser um UUID valido' })
  invoiceId!: string;
}

// ✨ NOVO FLUXO: Emissão completa e manual de NFS-e
export class EmitirNfseCompleteDto {
  // ✅ Dados Gerais
  @ApiProperty({
    description: 'Data de competência (quando o serviço foi prestado)',
    example: '2026-06-06',
  })
  @IsDate({ message: 'dataCompetencia deve ser uma data válida' })
  dataCompetencia!: Date;

  @ApiProperty({ description: 'Série da nota', example: '001', required: false })
  @IsString()
  @MaxLength(3)
  @IsOptional()
  serie?: string;

  // ✅ Cliente/Tomador
  @ApiProperty({ description: 'ID do Cliente', example: 'uuid-client' })
  @IsUUID('4')
  clienteId!: string;

  @ApiProperty({
    description: 'CPF/CNPJ do tomador (somente números)',
    example: '11897171000181',
  })
  @IsString()
  @IsOptional()
  tomadorCpfCnpj?: string;

  @ApiProperty({
    description: 'Email do tomador',
    example: 'contato@empresa.com',
  })
  @IsEmail()
  @IsOptional()
  tomadorEmail?: string;

  @ApiProperty({
    description: 'Inscrição Municipal do tomador',
    example: '123456',
    required: false,
  })
  @IsString()
  @IsOptional()
  tomadorInscricaoMunicipal?: string;

  @ApiProperty({
    description: 'Inscrição Estadual do tomador',
    example: '123456789.012.345',
    required: false,
  })
  @IsString()
  @IsOptional()
  tomadorInscricaoEstadual?: string;

  // ✅ Serviço (CRÍTICO - NOVO)
  @ApiProperty({
    description:
      'Código do serviço conforme LC 116/2003 (4 dígitos). Exemplos: 1504 (Locação), 7701 (Transporte)',
    example: '1504',
  })
  @IsString()
  @MinLength(4, { message: 'Código deve ter 4 dígitos conforme LC 116' })
  @MaxLength(4)
  codigoServico!: string;

  @ApiProperty({
    description: 'Descrição detalhada do serviço (mínimo 20 caracteres)',
    example:
      'Locação de escavadeira hidráulica Cat 320 com operador por 30 dias',
  })
  @IsString()
  @MinLength(20, { message: 'Descrição deve ter no mínimo 20 caracteres' })
  discriminacao!: string;

  @ApiProperty({
    description: 'Local onde o serviço foi prestado',
    example: 'Canteiro de obras - Rua das Flores, 100',
  })
  @IsString()
  @MinLength(10)
  localPrestacao!: string;

  @ApiProperty({
    description:
      'Município onde o serviço foi prestado (local de incidência fiscal)',
    example: 'Porto Velho',
  })
  @IsString()
  @MinLength(3)
  municipioIncidencia!: string;

  // ✅ Valores
  @ApiProperty({
    description: 'Valor total do serviço em reais',
    example: 10000.0,
  })
  @IsNumber()
  @Min(0.01, { message: 'Valor deve ser maior que R$ 0,01' })
  valorServicos!: number;

  @ApiProperty({
    description: 'Deduções (se houver)',
    example: 1000.0,
    required: false,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  valorDeducoes?: number;

  @ApiProperty({
    description:
      'Alíquota ISS em percentual decimal (ex: 0.03 para 3%, 0.05 para 5%)',
    example: 0.03,
  })
  @IsNumber()
  @Min(0)
  @Max(1)
  aliquotaIss!: number;

  // ✅ Retenções (Opcional)
  @ApiProperty({
    description: 'Retenção de IRRF (Imposto de Renda)',
    example: 50.0,
    required: false,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  retencaoIrrf?: number;

  @ApiProperty({
    description: 'Retenção de PIS',
    example: 75.0,
    required: false,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  retencaoPis?: number;

  @ApiProperty({
    description: 'Retenção de COFINS',
    example: 150.0,
    required: false,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  retencaoCofins?: number;

  @ApiProperty({
    description: 'Retenção de CSLL',
    example: 75.0,
    required: false,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  retencaoCsll?: number;

  @ApiProperty({
    description: 'Retenção de INSS',
    example: 150.0,
    required: false,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  retencaoInss?: number;

  // ✅ Opcional: Vinculação com SO/Invoice
  @ApiProperty({
    description: 'ID da Ordem de Serviço (opcional)',
    required: false,
  })
  @IsUUID('4')
  @IsOptional()
  serviceOrderId?: string;

  @ApiProperty({
    description: 'ID da Fatura (opcional)',
    required: false,
  })
  @IsUUID('4')
  @IsOptional()
  invoiceId?: string;
}

// DTO para cancelamento (MELHORADO)
export class CancelarNfseDto {
  @ApiProperty({
    description: 'Motivo do cancelamento (mínimo 10 caracteres)',
    example: 'Emissão indevida - Serviço não foi realizado',
  })
  @IsString()
  @MinLength(10, { message: 'Motivo deve ter no mínimo 10 caracteres' })
  @MaxLength(500, { message: 'Motivo não pode ultrapassar 500 caracteres' })
  motivo!: string;
}
