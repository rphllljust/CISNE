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
 * Guard que valida se a OS pode ser validada
 * Uso: @UseGuards(ServiceOrderValidatableGuard)
 * Busca serviceOrderId no body, params ou query
 */
@Injectable()
export class ServiceOrderValidatableGuard implements CanActivate {
  constructor(
    @Inject(BusinessRulesService)
    private businessRules: BusinessRulesService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();

    // Buscar serviceOrderId em body, params ou query
    const serviceOrderId =
      request.body?.serviceOrderId ||
      request.params?.serviceOrderId ||
      request.params?.id ||
      request.query?.serviceOrderId;

    if (!serviceOrderId) {
      throw new BadRequestException(
        'serviceOrderId é obrigatório (body, params ou query)'
      );
    }

    try {
      await this.businessRules.validateServiceOrderCanBeValidated(
        serviceOrderId as string
      );
      return true;
    } catch (error) {
      throw error;
    }
  }
}
