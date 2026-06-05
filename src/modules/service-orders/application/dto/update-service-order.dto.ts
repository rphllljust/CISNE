import { ApiPropertyOptional } from '@nestjs/swagger';
import { Priority } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsNumber, IsObject, IsOptional, IsString, IsUUID } from 'class-validator';

export class UpdateServiceOrderDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @ValidateIf((obj) => obj.'FIELD' !== undefined && obj.'FIELD' !== null && obj.'FIELD' !== '')
  @IsUUID()
  clientId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @ValidateIf((obj) => obj.'FIELD' !== undefined && obj.'FIELD' !== null && obj.'FIELD' !== '')
  @IsUUID()
  serviceTypeId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @ValidateIf((obj) => obj.'FIELD' !== undefined && obj.'FIELD' !== null && obj.'FIELD' !== '')
  @IsUUID()
  assignedTeamId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @ValidateIf((obj) => obj.'FIELD' !== undefined && obj.'FIELD' !== null && obj.'FIELD' !== '')
  @IsUUID()
  assignedTechnicianId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @ValidateIf((obj) => obj.'FIELD' !== undefined && obj.'FIELD' !== null && obj.'FIELD' !== '')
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
}
