import { ApiPropertyOptional } from '@nestjs/swagger';
import { Priority, ServiceOrderStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsDateString, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '../../../../common/dto/pagination-query.dto';

export class ListServiceOrdersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ServiceOrderStatus })
  @IsOptional()
  @IsEnum(ServiceOrderStatus)
  status?: ServiceOrderStatus;

  @ApiPropertyOptional({ enum: Priority })
  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.'FIELD' !== undefined && obj.'FIELD' !== null && obj.'FIELD' !== '')
  @IsUUID()
  clientId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.'FIELD' !== undefined && obj.'FIELD' !== null && obj.'FIELD' !== '')
  @IsUUID()
  serviceTypeId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.'FIELD' !== undefined && obj.'FIELD' !== null && obj.'FIELD' !== '')
  @IsUUID()
  assignedTeamId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.'FIELD' !== undefined && obj.'FIELD' !== null && obj.'FIELD' !== '')
  @IsUUID()
  assignedTechnicianId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional()
  @Transform(({ value }) => value === 'true')
  @IsOptional()
  @IsBoolean()
  slaBreached?: boolean;
}
