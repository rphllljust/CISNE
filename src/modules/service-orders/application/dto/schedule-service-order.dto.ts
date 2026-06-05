import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsDateString, IsOptional, IsString, IsUUID } from 'class-validator';

const normalizeOptionalUuid = ({ value }: { value: unknown }): string | undefined =>
  value === '' || value === null ? undefined : (value as string);

export class ScheduleServiceOrderDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  serviceOrderId!: string;

  @ApiProperty({ format: 'date-time' })
  @IsDateString()
  scheduledStart!: string;

  @ApiProperty({ format: 'date-time' })
  @IsDateString()
  scheduledEnd!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(normalizeOptionalUuid)
  @IsUUID()
  teamId?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(normalizeOptionalUuid)
  @IsUUID()
  technicianId?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(normalizeOptionalUuid)
  @IsUUID()
  vehicleId?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(normalizeOptionalUuid)
  @IsUUID()
  driverId?: string | null;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsDateString()
  windowStart?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  @IsOptional()
  @IsDateString()
  windowEnd?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Id do agendamento anterior, em caso de reagendamento' })
  @IsOptional()
  @Transform(normalizeOptionalUuid)
  @IsUUID()
  rescheduledFromId?: string;
}
