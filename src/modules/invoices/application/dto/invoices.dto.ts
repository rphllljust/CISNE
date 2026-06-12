import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttachmentCategory, InvoiceStatus } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  IsBoolean,
  ValidateIf
} from 'class-validator';

import { PaginationQueryDto } from '../../../../common/dto/pagination-query.dto';

export class EmitInvoiceDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  serviceOrderId!: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsDateString()
  issueDate?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ description: 'Valor bruto da nota', example: 1500.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  grossAmount?: number;

  @ApiPropertyOptional({ description: 'Desconto aplicado', example: 100.0, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  discountAmount?: number;

  @ApiPropertyOptional({ description: 'Tributos aplicados', example: 75.25, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  taxAmount?: number;

  @ApiPropertyOptional({ example: 'NFS' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  series?: string;

  @ApiPropertyOptional({ example: 'NFS-e externa #A1B2C3' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  externalReference?: string;
}

export class CancelInvoiceDto {
  @ApiProperty({ example: 'Cancelamento por divergencia comercial' })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class SendInvoiceEmailDto {
  @ApiPropertyOptional({
    description: 'E-mail de destino. Se omitido, usa o e-mail do cliente'
  })
  @IsOptional()
  @IsString()
  @MaxLength(254)
  to?: string;

  @ApiPropertyOptional({ description: 'Assunto do e-mail' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  subject?: string;

  @ApiPropertyOptional({ description: 'Mensagem em texto puro' })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  message?: string;

  @ApiPropertyOptional({ description: 'Anexa o PDF gerado da nota', default: true })
  @IsOptional()
  @IsBoolean()
  includePdf?: boolean;

  @ApiPropertyOptional({ description: 'Anexa o XML da NFS-e quando disponivel', default: true })
  @IsOptional()
  @IsBoolean()
  includeXml?: boolean;
}

export class UploadInvoiceAttachmentDto {
  @ApiPropertyOptional({ enum: AttachmentCategory })
  @IsOptional()
  @IsEnum(AttachmentCategory)
  category?: AttachmentCategory;
}

export class ListInvoicesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: InvoiceStatus })
  @IsOptional()
  @IsEnum(InvoiceStatus)
  status?: InvoiceStatus;

  @ApiPropertyOptional({ description: 'Status financeiro derivado', example: 'OPEN' })
  @IsOptional()
  @IsIn(['OPEN', 'PAID', 'CANCELED'])
  financialStatus?: 'OPEN' | 'PAID' | 'CANCELED';

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.clientId !== undefined && obj.clientId !== null && obj.clientId !== '')
  @IsUUID()
  clientId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.serviceOrderId !== undefined && obj.serviceOrderId !== null && obj.serviceOrderId !== '')
  @IsUUID()
  serviceOrderId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.contractId !== undefined && obj.contractId !== null && obj.contractId !== '')
  @IsUUID()
  contractId?: string;

  @ApiPropertyOptional({ description: 'Filtra pelo numero da nota', example: 1234 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 0 })
  @Min(1)
  invoiceNumber?: number;

  @ApiPropertyOptional({ description: 'Filtra pela serie', example: 'NFS' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  series?: string;

  @ApiPropertyOptional({ description: 'Busca por referencia externa' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  externalReference?: string;

  @ApiPropertyOptional({ description: 'Busca pelo nome do cliente' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  clientSearch?: string;

  @ApiPropertyOptional({ description: 'Busca pelo CPF/CNPJ do cliente' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  taxIdSearch?: string;

  @ApiPropertyOptional({ description: 'Busca pela OS vinculada' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  orderSearch?: string;

  @ApiPropertyOptional({ description: 'Filtra pelo tipo de documento', example: 'NFS-E' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  documentType?: string;

  @ApiPropertyOptional({ format: 'date-time', description: 'Data inicial da emissao' })
  @IsOptional()
  @IsDateString()
  issuedFrom?: string;

  @ApiPropertyOptional({ format: 'date-time', description: 'Data final da emissao' })
  @IsOptional()
  @IsDateString()
  issuedTo?: string;

  @ApiPropertyOptional({ description: 'Valor minimo bruto', example: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  minAmount?: number;

  @ApiPropertyOptional({ description: 'Valor maximo bruto', example: 99999.99 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  maxAmount?: number;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}
