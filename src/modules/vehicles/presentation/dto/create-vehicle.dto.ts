import { IsString, IsNumber, IsOptional, IsDateString, IsEnum } from 'class-validator';

export enum VehicleStatusEnum {
  DISPONIVEL = 'DISPONIVEL',
  EM_SERVICO = 'EM_SERVICO',
  EM_MANUTENCAO = 'EM_MANUTENCAO',
  BLOQUEADO = 'BLOQUEADO',
  AGUARDANDO_DOCUMENTO = 'AGUARDANDO_DOCUMENTO',
}

export class CreateVehicleDto {
  @IsString()
  placa!: string;

  @IsString()
  @IsOptional()
  chassi?: string;

  @IsString()
  @IsOptional()
  motor?: string;

  @IsString()
  @IsOptional()
  cor?: string;

  @IsNumber()
  @IsOptional()
  anoFabricacao?: number;

  @IsNumber()
  @IsOptional()
  anoModelo?: number;

  @IsNumber()
  @IsOptional()
  km?: number;
}

export class UpdateVehicleDto {
  @IsString()
  @IsOptional()
  placa?: string;

  @IsString()
  @IsOptional()
  chassi?: string;

  @IsString()
  @IsOptional()
  motor?: string;

  @IsString()
  @IsOptional()
  cor?: string;

  @IsNumber()
  @IsOptional()
  km?: number;

  @IsEnum(VehicleStatusEnum)
  @IsOptional()
  status?: VehicleStatusEnum;

  @IsDateString()
  @IsOptional()
  proximaManutencao?: string;

  @IsDateString()
  @IsOptional()
  seguroVencimentoEm?: string;

  @IsDateString()
  @IsOptional()
  ipvaVencimentoEm?: string;
}
