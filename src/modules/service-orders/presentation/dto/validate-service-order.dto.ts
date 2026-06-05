import { IsString, IsNumber, IsOptional, IsPositive } from 'class-validator';

export class ValidateServiceOrderDto {
  @IsString()
  @IsOptional()
  reason?: string;
}

export class RejectServiceOrderDto {
  @IsString()
  rejectionReason!: string;
}

export class RegisterCostDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  costValue!: number;

  @IsString()
  @IsOptional()
  description?: string;
}
