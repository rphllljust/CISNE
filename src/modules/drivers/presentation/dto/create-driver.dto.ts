import { IsString, IsEmail, IsOptional, IsDateString, IsEnum } from 'class-validator';

export enum DriverStatusEnum {
  DISPONIVEL = 'DISPONIVEL',
  EM_SERVICO = 'EM_SERVICO',
  BLOQUEADO = 'BLOQUEADO',
  DOCUMENTO_VENCIDO = 'DOCUMENTO_VENCIDO',
  INATIVO = 'INATIVO',
}

export class CreateDriverDto {
  @IsString()
  nome!: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  telefone?: string;

  @IsString()
  cpf!: string;

  @IsString()
  cnh!: string;

  @IsDateString()
  cnhVencimentoEm!: string;

  @IsString()
  categoriaCnh!: string; // A, B, C, D, etc

  @IsDateString()
  dataContratacao!: string;

  @IsString()
  @IsOptional()
  endereco?: string;

  @IsString()
  @IsOptional()
  observacoes?: string;
}

export class UpdateDriverDto {
  @IsString()
  @IsOptional()
  nome?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  telefone?: string;

  @IsDateString()
  @IsOptional()
  cnhVencimentoEm?: string;

  @IsEnum(DriverStatusEnum)
  @IsOptional()
  status?: DriverStatusEnum;

  @IsString()
  @IsOptional()
  endereco?: string;

  @IsString()
  @IsOptional()
  observacoes?: string;
}
