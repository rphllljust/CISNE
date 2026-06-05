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
 * Guard que valida se o motorista está disponível para agendamento
 * Uso: @UseGuards(DriverAvailableGuard)
 * Busca driverId no body, params ou query
 */
@Injectable()
export class DriverAvailableGuard implements CanActivate {
  constructor(
    @Inject(BusinessRulesService)
    private businessRules: BusinessRulesService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();

    // Buscar driverId em body, params ou query
    const driverId =
      request.body?.driverId ||
      request.params?.driverId ||
      request.query?.driverId;

    // Se não especificado, permitir (pode ser agendamento sem motorista)
    if (!driverId) {
      return true;
    }

    try {
      await this.businessRules.validateDriverAvailable(driverId as string);
      return true;
    } catch (error) {
      throw error;
    }
  }
}
