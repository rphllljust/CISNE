import { IsString, IsDateString, IsArray, IsOptional } from 'class-validator';

export class CreateMeasurementDto {
  @IsString()
  @IsOptional()
  contractId?: string;

  @IsString()
  @IsOptional()
  clientUnitId?: string;

  @IsDateString()
  dataInicio!: string;

  @IsDateString()
  dataFim!: string;

  @IsArray()
  @IsOptional()
  serviceOrderIds?: string[];

  @IsString()
  @IsOptional()
  observacoes?: string;
}

export class ApproveMeasurementDto {
  @IsOptional()
  valorAprovado?: number;
}

export class ApprovePartialMeasurementDto {
  @IsOptional()
  valorAprovado?: number;

  @IsString()
  motivoRejeicao!: string;
}

export class RejectMeasurementDto {
  @IsString()
  motivoRejeicao!: string;
}
