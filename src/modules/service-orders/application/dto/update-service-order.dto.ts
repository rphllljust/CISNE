import { ApiPropertyOptional } from '@nestjs/swagger';
import { AttachmentCategory, Priority } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import { IsArray, IsDateString, IsEnum, IsNumber, IsObject, IsOptional, IsString, IsUUID, ValidateNested } from 'class-validator';

const normalizeOptionalUuid = ({ value }: { value: unknown }): string | undefined =>
  value === '' || value === null ? undefined : (value as string);

export class UpdateServiceOrderDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(normalizeOptionalUuid)
  @IsUUID()
  clientId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(normalizeOptionalUuid)
  @IsUUID()
  serviceTypeId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(normalizeOptionalUuid)
  @IsUUID()
  assignedTeamId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(normalizeOptionalUuid)
  @IsUUID()
  assignedTechnicianId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(normalizeOptionalUuid)
  @IsUUID()
  locationAddressId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: Priority })
  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @ApiPropertyOptional({ example: 1250.5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  estimatedValue?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scheduledStartAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scheduledEndAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  windowStart?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  windowEnd?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  internalNotes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerNotes?: string;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true,
    description: 'Campos dinamicos condicionais do setor'
  })
  @IsOptional()
  @IsObject()
  dynamicFields?: Record<string, unknown>;

  @ApiPropertyOptional({ type: [Object] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ServiceOrderAttachmentInputDto)
  attachments?: ServiceOrderAttachmentInputDto[];
}

class ServiceOrderAttachmentInputDto {
  @ApiPropertyOptional()
  @IsString()
  fileName!: string;

  @ApiPropertyOptional()
  @IsString()
  originalFileName!: string;

  @ApiPropertyOptional()
  @IsString()
  mimeType!: string;

  @ApiPropertyOptional({ example: 1240000 })
  @Type(() => Number)
  @IsNumber()
  sizeBytes!: number;

  @ApiPropertyOptional()
  @IsString()
  storagePath!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  checksum?: string;

  @ApiPropertyOptional({ enum: AttachmentCategory })
  @IsOptional()
  @IsEnum(AttachmentCategory)
  category?: AttachmentCategory;
}
