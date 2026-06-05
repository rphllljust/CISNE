import {
  Injectable,
  CanActivate,
  ExecutionContext,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { Request } from 'express';

import { BusinessRulesService } from '../services/business-rules.service';

/**
 * Guard que valida se o veículo está disponível para agendamento
 * Uso: @UseGuards(VehicleAvailableGuard)
 * Busca vehicleId no body, params ou query
 */
@Injectable()
export class VehicleAvailableGuard implements CanActivate {
  constructor(
    @Inject(BusinessRulesService)
    private businessRules: BusinessRulesService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();

    // Buscar vehicleId em body, params ou query
    const vehicleId =
      request.body?.vehicleId ||
      request.params?.vehicleId ||
      request.query?.vehicleId;

    // Se não especificado, permitir (pode ser agendamento sem veículo)
    if (!vehicleId) {
      return true;
    }

    try {
      await this.businessRules.validateVehicleAvailable(vehicleId as string);
      return true;
    } catch (error) {
      throw error;
    }
  }
}
