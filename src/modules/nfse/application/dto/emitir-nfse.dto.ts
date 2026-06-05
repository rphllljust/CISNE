import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsString, MinLength } from 'class-validator';

export class EmitirNfseDto {
  @ApiProperty({ description: 'ID da Ordem de Servico' })
  @IsUUID('4', { message: 'serviceOrderId deve ser um UUID valido' })
  serviceOrderId!: string;

  @ApiProperty({ description: 'ID da Invoice' })
  @IsUUID('4', { message: 'invoiceId deve ser um UUID valido' })
  invoiceId!: string;
}

export class CancelarNfseDto {
  @ApiProperty({ description: 'Motivo do cancelamento (minimo 10 caracteres)' })
  @IsString()
  @MinLength(10, { message: 'Motivo deve ter no minimo 10 caracteres' })
  motivo!: string;
}
