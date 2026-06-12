import { ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationReadState, NotificationSeverity } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';

import { PaginationQueryDto } from '../../../../common/dto/pagination-query.dto';

const notificationPriorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;

export class ListNotificationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'ordenes de servico' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ example: 'service-orders' })
  @IsOptional()
  @IsString()
  module?: string;

  @ApiPropertyOptional({ example: 'operational' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ enum: notificationPriorities })
  @IsOptional()
  @IsString()
  priority?: (typeof notificationPriorities)[number];

  @ApiPropertyOptional({ enum: NotificationSeverity })
  @IsOptional()
  @IsEnum(NotificationSeverity)
  severity?: NotificationSeverity;

  @ApiPropertyOptional({ enum: NotificationReadState })
  @IsOptional()
  @IsEnum(NotificationReadState)
  status?: NotificationReadState;

  @ApiPropertyOptional({ example: 'b7be9627-c5ea-4b18-9330-0447b12227fd' })
  @IsOptional()
  @IsString()
  recipientUserId?: string;

  @ApiPropertyOptional({ example: 'SUPER_ADMIN' })
  @IsOptional()
  @IsString()
  recipientRole?: string;

  @ApiPropertyOptional({ example: 'service_order' })
  @IsOptional()
  @IsString()
  relatedEntity?: string;

  @ApiPropertyOptional({ example: 'uuid' })
  @IsOptional()
  @IsString()
  relatedEntityId?: string;

  @ApiPropertyOptional({ example: true })
  @Transform(({ value }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  unreadOnly?: boolean;

  @ApiPropertyOptional({ example: true })
  @Transform(({ value }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  criticalOnly?: boolean;

  @ApiPropertyOptional({ example: true })
  @Transform(({ value }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  actionPendingOnly?: boolean;

  @ApiPropertyOptional({ example: '2026-06-01T00:00:00.000Z' })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-06-30T23:59:59.999Z' })
  @IsOptional()
  @IsString()
  endDate?: string;
}
