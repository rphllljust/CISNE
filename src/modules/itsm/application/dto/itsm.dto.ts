import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  AttachmentCategory,
  ChangeCategory,
  ChangeRiskLevel,
  ChangeStatus,
  CommentVisibility,
  Priority,
  ProblemActionStatus,
  ProblemStatus
} from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsDateString, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

import { PaginationQueryDto } from '../../../../common/dto/pagination-query.dto';

export class CreateProblemRecordDto {
  @ApiProperty()
  @IsString()
  code!: string;

  @ApiProperty()
  @IsString()
  title!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiPropertyOptional({ enum: Priority, default: Priority.MEDIUM })
  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  impact?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rootCause?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  workaround?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @IsUUID()
  ownerId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @IsUUID()
  relatedServiceOrderId?: string;
}

export class UpdateProblemRecordDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: ProblemStatus })
  @IsOptional()
  @IsEnum(ProblemStatus)
  status?: ProblemStatus;

  @ApiPropertyOptional({ enum: Priority })
  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  impact?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rootCause?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  workaround?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @IsUUID()
  ownerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  resolvedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  closedAt?: string;
}

export class ListProblemRecordsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ProblemStatus })
  @IsOptional()
  @IsEnum(ProblemStatus)
  status?: ProblemStatus;

  @ApiPropertyOptional({ enum: Priority })
  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @IsUUID()
  ownerId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @IsUUID()
  openedById?: string;
}

export class CreateProblemCommentDto {
  @ApiProperty()
  @IsString()
  message!: string;

  @ApiPropertyOptional({ enum: CommentVisibility, default: CommentVisibility.INTERNAL })
  @IsOptional()
  @IsEnum(CommentVisibility)
  visibility?: CommentVisibility;
}

export class CreateProblemAttachmentDto {
  @ApiPropertyOptional({ enum: AttachmentCategory, default: AttachmentCategory.DOCUMENT })
  @IsOptional()
  @IsEnum(AttachmentCategory)
  category?: AttachmentCategory;
}

export class CreateProblemIncidentDto {
  @ApiProperty()
  @IsString()
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  incidentCode?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @IsUUID()
  serviceOrderId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  source?: string;
}

export class CreateProblemActionPlanDto {
  @ApiProperty()
  @IsString()
  title!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @IsUUID()
  ownerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dueAt?: string;

  @ApiPropertyOptional({ enum: ProblemActionStatus, default: ProblemActionStatus.OPEN })
  @IsOptional()
  @IsEnum(ProblemActionStatus)
  status?: ProblemActionStatus;
}

export class UpdateProblemActionPlanDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @IsUUID()
  ownerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dueAt?: string;

  @ApiPropertyOptional({ enum: ProblemActionStatus })
  @IsOptional()
  @IsEnum(ProblemActionStatus)
  status?: ProblemActionStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  completedAt?: string;
}

export class CreateProblemRiskDto {
  @ApiProperty()
  @IsString()
  title!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiPropertyOptional({ enum: Priority, default: Priority.MEDIUM })
  @IsOptional()
  @IsEnum(Priority)
  severity?: Priority;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mitigation?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @IsUUID()
  ownerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}

export class ListChangeRequestsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ChangeStatus })
  @IsOptional()
  @IsEnum(ChangeStatus)
  status?: ChangeStatus;

  @ApiPropertyOptional({ enum: ChangeCategory, description: 'Filtro por categoria (type no frontend)' })
  @IsOptional()
  @IsEnum(ChangeCategory)
  category?: ChangeCategory;

  @ApiPropertyOptional({ enum: ChangeRiskLevel })
  @IsOptional()
  @IsEnum(ChangeRiskLevel)
  riskLevel?: ChangeRiskLevel;
}

export class CreateChangeRequestDto {
  @ApiProperty()
  @IsString()
  code!: string;

  @ApiProperty()
  @IsString()
  title!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiPropertyOptional({ enum: ChangeCategory, default: ChangeCategory.NORMAL })
  @IsOptional()
  @IsEnum(ChangeCategory)
  category?: ChangeCategory;

  @ApiPropertyOptional({ enum: ChangeRiskLevel, default: ChangeRiskLevel.MEDIUM })
  @IsOptional()
  @IsEnum(ChangeRiskLevel)
  riskLevel?: ChangeRiskLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  impactAnalysis?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  implementationPlan?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rollbackPlan?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scheduledStartAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scheduledEndAt?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @IsUUID()
  problemId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  relatedServiceOrderId?: string;
}

export class UpdateChangeRequestDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: ChangeCategory })
  @IsOptional()
  @IsEnum(ChangeCategory)
  category?: ChangeCategory;

  @ApiPropertyOptional({ enum: ChangeStatus })
  @IsOptional()
  @IsEnum(ChangeStatus)
  status?: ChangeStatus;

  @ApiPropertyOptional({ enum: ChangeRiskLevel })
  @IsOptional()
  @IsEnum(ChangeRiskLevel)
  riskLevel?: ChangeRiskLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  impactAnalysis?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  implementationPlan?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rollbackPlan?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scheduledStartAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scheduledEndAt?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @IsUUID()
  problemId?: string;
}

export class ListProblemTimelineQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  kind?: string;
}

export class ItsmMetricsQueryDto {
  @ApiPropertyOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsOptional()
  @IsBoolean()
  onlyOpen?: boolean;
}
