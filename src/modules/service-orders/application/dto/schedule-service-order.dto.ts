import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID, IsNotEmpty, Transform } from 'class-validator';

export class ScheduleServiceOrderDto {
  @ApiProperty({ format: 'uuid' })
  @IsNotEmpty()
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
  @Transform(({ value }) => (value === '' ? null : value))
  @IsUUID('4', { each: false, message: 'teamId must be a valid UUID' })
  teamId?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @IsUUID('4', { each: false, message: 'technicianId must be a valid UUID' })
  technicianId?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @IsUUID('4', { each: false, message: 'vehicleId must be a valid UUID' })
  vehicleId?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @IsUUID('4', { each: false, message: 'driverId must be a valid UUID' })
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
  @Transform(({ value }) => (value === '' || value === null ? undefined : value))
  @ValidateIf((obj) => obj.'FIELD' !== undefined && obj.'FIELD' !== null && obj.'FIELD' !== '')
  @IsUUID()
  rescheduledFromId?: string;
}
