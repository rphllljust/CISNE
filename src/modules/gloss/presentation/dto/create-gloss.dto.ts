import { IsString, IsNumber, IsPositive, IsOptional } from 'class-validator';

export class CreateGlossDto {
  @IsString()
  @IsOptional()
  measurementId?: string;

  @IsString()
  @IsOptional()
  serviceOrderId?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  valorCobrado!: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  valorAprovado!: number;

  @IsString()
  motivo!: string;
}

export class UpdateGlossDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @IsOptional()
  valorAprovado?: number;

  @IsString()
  @IsOptional()
  motivo?: string;
}
