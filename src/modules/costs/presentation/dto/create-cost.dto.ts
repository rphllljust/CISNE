import { IsString, IsNumber, IsPositive, IsOptional, IsEnum } from 'class-validator';

export enum CostTypeEnum {
  ABASTECIMENTO = 'ABASTECIMENTO',
  MANUTENCAO = 'MANUTENCAO',
  MOTORISTA = 'MOTORISTA',
  EQUIPAMENTO = 'EQUIPAMENTO',
  OUTRO = 'OUTRO',
}

export class CreateCostDto {
  @IsString()
  @IsOptional()
  serviceOrderId?: string;

  @IsString()
  @IsOptional()
  contractId?: string;

  @IsString()
  @IsOptional()
  vehicleId?: string;

  @IsString()
  @IsOptional()
  driverId?: string;

  @IsEnum(CostTypeEnum)
  tipo!: CostTypeEnum;

  @IsString()
  descricao!: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  valor!: number;

  @IsOptional()
  metadadosJson?: Record<string, any>;
}

export class UpdateCostDto {
  @IsString()
  @IsOptional()
  descricao?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @IsOptional()
  valor?: number;

  @IsOptional()
  metadadosJson?: Record<string, any>;
}
