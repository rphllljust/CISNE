import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsIn, IsOptional, IsString } from 'class-validator';

import { PaginationQueryDto } from '../../../../common/dto/pagination-query.dto';

export class ListAuditLogsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'service_order' })
  @IsOptional()
  @IsString()
  resource?: string;

  @ApiPropertyOptional({ example: 'SERVICE_ORDER_CREATED' })
  @IsOptional()
  @IsString()
  action?: string;

  @ApiPropertyOptional({ example: 'users' })
  @IsOptional()
  @IsString()
  module?: string;

  @ApiPropertyOptional({ example: 'User' })
  @IsOptional()
  @IsString()
  entityName?: string;

  @ApiPropertyOptional({ example: '8d6f0c0d-1e2a-4f8f-bd61-4e5d7c9b1234' })
  @IsOptional()
  @IsString()
  resourceId?: string;

  @ApiPropertyOptional({ example: '8d6f0c0d-1e2a-4f8f-bd61-4e5d7c9b1234' })
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional({ example: 'USER_UPDATED' })
  @IsOptional()
  @IsString()
  actionType?: string;

  @ApiPropertyOptional({ example: 'SUCCESS', enum: ['SUCCESS', 'FAILED', 'DENIED'] })
  @IsOptional()
  @IsIn(['SUCCESS', 'FAILED', 'DENIED'])
  status?: 'SUCCESS' | 'FAILED' | 'DENIED';

  @ApiPropertyOptional({ example: 'WARN', enum: ['INFO', 'WARN', 'ERROR'] })
  @IsOptional()
  @IsIn(['INFO', 'WARN', 'ERROR'])
  severity?: 'INFO' | 'WARN' | 'ERROR';

  @ApiPropertyOptional({ example: '2026-06-01T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-06-09T23:59:59.999Z' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ example: 'admin@oms.local' })
  @IsOptional()
  @IsString()
  actorEmail?: string;

  @ApiPropertyOptional({ example: 'Maria Silva' })
  @IsOptional()
  @IsString()
  userName?: string;

  @ApiPropertyOptional({ example: 'ADMIN' })
  @IsOptional()
  @IsString()
  userRole?: string;

  @ApiPropertyOptional({ example: '192.168.0.10' })
  @IsOptional()
  @IsString()
  ip?: string;

  @ApiPropertyOptional({ example: '/api/v1/users/123' })
  @IsOptional()
  @IsString()
  requestPath?: string;

  @ApiPropertyOptional({ example: 'Mozilla/5.0' })
  @IsOptional()
  @IsString()
  userAgent?: string;
}
