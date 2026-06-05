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
 * Guard que valida se o contrato especificado está ACTIVE
 * Uso: @UseGuards(ContractActiveGuard)
 * Busca contractId no body, params ou query
 */
@Injectable()
export class ContractActiveGuard implements CanActivate {
  constructor(
    @Inject(BusinessRulesService)
    private businessRules: BusinessRulesService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();

    // Buscar contractId em body, params ou query
    const contractId =
      request.body?.contractId ||
      request.params?.contractId ||
      request.query?.contractId;

    if (!contractId) {
      throw new BadRequestException(
        'contractId é obrigatório (body, params ou query)'
      );
    }

    try {
      await this.businessRules.validateContractActive(contractId as string);
      return true;
    } catch (error) {
      throw error;
    }
  }
}
