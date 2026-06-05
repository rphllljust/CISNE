import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  IsArray,
  Min,
  Max,
  ValidateNested
} from 'class-validator';

import { ActionType, FailureSeverity, FailureType, RcaMethod } from '../../domain/entities/failure-history.entity';

export class CreateFailureHistoryDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  assetId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  serviceOrderId!: string;

  @ApiProperty({ enum: FailureType })
  @IsEnum(FailureType)
  failureType!: FailureType;

  @ApiProperty({ enum: FailureSeverity })
  @IsEnum(FailureSeverity)
  severity!: FailureSeverity;

  @ApiProperty({ type: [String], example: ['Motor não liga', 'Vibrações estranhas'] })
  @IsArray()
  @IsString({ each: true })
  symptoms!: string[];

  @ApiProperty()
  @IsDateString()
  failureStartedAt!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  failureResolvedAt?: string;

  @ApiProperty({ enum: ActionType })
  @IsEnum(ActionType)
  actionType!: ActionType;

  @ApiProperty()
  @IsString()
  actionDescription!: string;

  @ApiProperty({ minimum: 1, example: 120 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  estimatedDowntimeMinutes!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rootCause?: string;

  @ApiPropertyOptional({ enum: RcaMethod })
  @IsOptional()
  @IsEnum(RcaMethod)
  rootCauseMethod?: RcaMethod;

  @ApiPropertyOptional()
  @IsOptional()
  rcaDocument?: Record<string, unknown>;
}

export class RcaFiveWhysDto {
  @ApiProperty({ type: [Object] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RcaWhyStep)
  whyChain!: RcaWhyStep[];

  @ApiProperty()
  @IsString()
  rootCause!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  contributingFactors!: string[];

  @ApiProperty()
  @IsString()
  preventiveAction!: string;

  @ApiProperty()
  @IsString()
  correctiveAction!: string;
}

export class RcaWhyStep {
  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(5)
  level!: number;

  @ApiProperty()
  @IsString()
  question!: string;

  @ApiProperty()
  @IsString()
  answer!: string;
}

export class IshikawaAnalysisDto {
  @ApiProperty()
  @IsString()
  problemStatement!: string;

  @ApiProperty()
  categories!: Record<string, string[]>;

  @ApiProperty()
  @IsString()
  rootCause!: string;

  @ApiProperty()
  @IsString()
  recommendedAction!: string;
}

export class FailureStatisticsDto {
  @ApiProperty()
  @IsNumber()
  mttr!: number;  // Mean Time To Repair em minutos

  @ApiProperty()
  @IsNumber()
  mtbf!: number;  // Mean Time Between Failures em horas

  @ApiProperty()
  @IsNumber()
  availability!: number;  // 0-1, ex: 0.991

  @ApiProperty()
  @IsNumber()
  reliability!: number;  // Probabilidade de não falhar em 24h

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  failurePattern?: string;  // INCREASING, STABLE, DECREASING, RANDOM

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  trend?: string;  // Texto descritivo da tendência

  @ApiProperty()
  @IsNumber()
  recurrenceRate!: number;  // % de falhas recorrentes
}

export class AssetCriticalityDto {
  @ApiProperty({ format: 'uuid' })
  assetId!: string;

  @ApiProperty()
  assetName!: string;

  @ApiProperty({ example: 6.8 })
  criticalityScore!: number;

  @ApiProperty({ enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] })
  level!: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

  @ApiProperty()
  mtbf!: number;

  @ApiProperty()
  mttr!: number;

  @ApiProperty()
  availability!: number;

  @ApiProperty()
  lastFailure?: Date;

  @ApiProperty()
  recommendation!: string;

  @ApiProperty()
  riskFactors!: string[];
}

export class ABCCurveDto {
  @ApiProperty({ type: [AssetCriticalityDto] })
  A!: AssetCriticalityDto[];  // 20% mais críticos

  @ApiProperty({ type: [AssetCriticalityDto] })
  B!: AssetCriticalityDto[];  // 30% médio impacto

  @ApiProperty({ type: [AssetCriticalityDto] })
  C!: AssetCriticalityDto[];  // 50% baixo impacto

  @ApiProperty()
  insights!: string[];
}

export class FMEARowDto {
  @ApiProperty()
  @IsString()
  failureMode!: string;

  @ApiProperty()
  @IsString()
  effect!: string;

  @ApiProperty({ minimum: 1, maximum: 10 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(10)
  severity!: number;

  @ApiProperty({ minimum: 1, maximum: 10 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(10)
  occurrence!: number;

  @ApiProperty({ minimum: 1, maximum: 10 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(10)
  detection!: number;

  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  rpn!: number;  // = severity × occurrence × detection

  @ApiProperty()
  @IsString()
  recommendedAction!: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  targetSeverity?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  targetOccurrence?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  targetDetection?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  targetRPN?: number;
}

export class FMEAAnalysisDto {
  @ApiProperty({ format: 'uuid' })
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.'FIELD' !== undefined && obj.'FIELD' !== null && obj.'FIELD' !== '')
  @IsUUID()
  assetId!: string;

  @ApiProperty({ type: [FMEARowDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FMEARowDto)
  rows!: FMEARowDto[];

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  recommendations!: string[];

  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  criticalActionsCount!: number;  // RPN > 200
}

export class ParetoCurveDto {
  @ApiProperty()
  @IsString()
  failureType!: FailureType;

  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  frequency!: number;

  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  percentage!: number;

  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  acumulatedPercentage!: number;

  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  avgRepairTimeMinutes!: number;

  @ApiProperty()
  @IsString()
  recommendation!: string;
}
