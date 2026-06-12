import { IsString, IsNumber, IsPositive, IsOptional, IsEnum } from 'class-validator';

export enum ContractServiceUnit {
  HORA = 'HORA',
  VIAGEM = 'VIAGEM',
  FIXO = 'FIXO',
  QUANTIDADE = 'QUANTIDADE',
}

export class CreateContractServiceDto {
  @IsString()
  @IsOptional()
  contractId?: string;

  @IsString()
  serviceTypeId!: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  precoCobrado!: number;

  @IsEnum(ContractServiceUnit)
  unidade!: ContractServiceUnit;

  @IsNumber()
  @IsPositive()
  @IsOptional()
  quantidade?: number;

  @IsString()
  @IsOptional()
  observacoes?: string;
}

export class UpdateContractServiceDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @IsOptional()
  precoCobrado?: number;

  @IsNumber()
  @IsPositive()
  @IsOptional()
  quantidade?: number;

  @IsString()
  @IsOptional()
  observacoes?: string;
}
