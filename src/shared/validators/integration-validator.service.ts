import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../infrastructure/prisma/prisma.service';

/**
 * ServiÃ§o centralizado de validaÃ§Ã£o de integridade referencial
 * Evita problemas de dependÃªncia entre mÃ³dulos
 */
@Injectable()
export class IntegrationValidatorService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Validar se Cliente Ã© vÃ¡lido para operaÃ§Ã£o
   */
  async validateClient(clientId: string): Promise<void> {
    const client = await this.prisma.client.findFirst({
      where: {
        id: clientId,
        deletedAt: null,
        active: true
      }
    });

    if (!client) {
      throw new NotFoundException(
        'Cliente nÃ£o encontrado ou inativo. Verifique o ID e status.'
      );
    }
  }

  /**
   * Validar se ServiceType Ã© vÃ¡lido para operaÃ§Ã£o
   */
  async validateServiceType(serviceTypeId: string): Promise<void> {
    const serviceType = await this.prisma.serviceType.findFirst({
      where: {
        id: serviceTypeId,
        active: true
      }
    });

    if (!serviceType) {
      throw new NotFoundException(
        'Tipo de ServiÃ§o nÃ£o encontrado ou inativo. Verifique o ID e status.'
      );
    }
  }

  /**
   * Validar se User Ã© vÃ¡lido para operaÃ§Ã£o
   */
  async validateUser(userId: string): Promise<void> {
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        status: 'ACTIVE',
        deletedAt: null
      }
    });

    if (!user) {
      throw new NotFoundException(
        'UsuÃ¡rio nÃ£o encontrado ou inativo. Verifique o ID e status.'
      );
    }
  }

  /**
   * Validar se TÃ©cnico estÃ¡ em Time (compatibilidade)
   */
  async validateTechnicianInTeam(
    technicianId: string,
    teamId: string
  ): Promise<void> {
    const teamMember = await this.prisma.teamMember.findFirst({
      where: {
        userId: technicianId,
        teamId: teamId,
        active: true
      }
    });

    if (!teamMember) {
      throw new BadRequestException(
        'TÃ©cnico nÃ£o estÃ¡ vinculado ao time informado. ' +
        'Verifique a compatibilidade ou vincule o tÃ©cnico ao time primeiro.'
      );
    }

    const user = await this.prisma.user.findFirst({
      where: {
        id: technicianId,
        status: 'ACTIVE',
        deletedAt: null
      }
    });

    if (!user) {
      throw new BadRequestException(
        'TÃ©cnico inativo. Ative o usuÃ¡rio antes de atribuir.'
      );
    }

    const team = await this.prisma.team.findFirst({
      where: {
        id: teamId,
        active: true
      }
    });

    if (!team) {
      throw new BadRequestException(
        'Time inativo. Ative o time antes de usar.'
      );
    }
  }

  async validateTeam(teamId: string): Promise<void> {
    const team = await this.prisma.team.findFirst({
      where: {
        id: teamId,
        active: true
      }
    });

    if (!team) {
      throw new NotFoundException(
        'Time nÃ£o encontrado ou inativo. Verifique o ID e status.'
      );
    }
  }

  /**
   * Validar se Address pertence ao Client
   */
  async validateAddressBelongsToClient(
    addressId: string,
    clientId: string
  ): Promise<void> {
    const address = await this.prisma.address.findFirst({
      where: {
        id: addressId,
        clientId: clientId
      }
    });

    if (!address) {
      throw new BadRequestException(
        'EndereÃ§o nÃ£o encontrado ou nÃ£o pertence a este cliente. ' +
        'Verifique o ID do endereÃ§o.'
      );
    }
  }

  /**
   * Validar se Contract Ã© vÃ¡lido e ativo
   */
  async validateContract(
    contractId: string,
    clientId?: string
  ): Promise<void> {
    const contract = await this.prisma.contract.findFirst({
      where: {
        id: contractId,
        status: 'ACTIVE',
        ...(clientId && { clientId })
      }
    });

    if (!contract) {
      throw new BadRequestException(
        'Contrato nÃ£o encontrado, inativo ou nÃ£o pertence a este cliente. ' +
        'Verifique o ID e status do contrato.'
      );
    }
  }

  /**
   * Validar se SLA Ã© vÃ¡lido e ativo
   */
  async validateSLA(slaId: string): Promise<void> {
    const sla = await this.prisma.sLA.findFirst({
      where: {
        id: slaId,
        active: true
      }
    });

    if (!sla) {
      throw new NotFoundException(
        'SLA nÃ£o encontrado ou inativo. Verifique o ID e status.'
      );
    }
  }

  /**
   * Validar se Asset Ã© vÃ¡lido
   */
  async validateAsset(
    assetId: string,
    clientId?: string
  ): Promise<void> {
    const asset = await this.prisma.asset.findFirst({
      where: {
        id: assetId,
        active: true,
        deletedAt: null,
        OR: clientId ? [{ clientId }, { clientId: null }] : undefined
      }
    });

    if (!asset) {
      throw new NotFoundException(
        'Ativo nÃ£o encontrado ou inativo. ' +
        (clientId ? 'Verifique se pertence a este cliente.' : '')
      );
    }

    if (asset.clientId && clientId && asset.clientId !== clientId) {
      throw new BadRequestException(
        'Ativo pertence a outro cliente e nÃ£o pode ser vinculado.'
      );
    }
  }

  /**
   * Validar valores financeiros de Invoice
   */
  validateInvoiceAmounts(
    grossAmount: number | undefined,
    estimatedValue: number | undefined,
    discountAmount: number = 0,
    taxAmount: number = 0
  ): { grossAmount: number; netAmount: number } {
    const resolvedGrossAmount = grossAmount ?? estimatedValue;

    if (!resolvedGrossAmount || resolvedGrossAmount <= 0) {
      throw new BadRequestException(
        'Valor bruto invÃ¡lido. Deve ser maior que zero. ' +
        'ForneÃ§a grossAmount ou certifique-se de que estimatedValue estÃ¡ preenchido na Ordem de ServiÃ§o.'
      );
    }

    if (discountAmount < 0 || discountAmount > resolvedGrossAmount) {
      throw new BadRequestException(
        'Desconto invÃ¡lido. Deve estar entre 0 e valor bruto.'
      );
    }

    if (taxAmount < 0) {
      throw new BadRequestException(
        'Imposto invÃ¡lido. Deve ser maior ou igual a zero.'
      );
    }

    const netAmount = resolvedGrossAmount - discountAmount + taxAmount;
    if (netAmount <= 0) {
      throw new BadRequestException(
        'Valor lÃ­quido invÃ¡lido. ' +
        'Verifique se desconto nÃ£o Ã© maior que (bruto + imposto).'
      );
    }

    return { grossAmount: resolvedGrossAmount, netAmount };
  }

  /**
   * Validar se ServiceOrder pode emitir Invoice
   */
  async validateServiceOrderForInvoice(
    serviceOrderId: string
  ): Promise<{ estimatedValue: number | null; clientId: string; status: string }> {
    const serviceOrder = await this.prisma.serviceOrder.findUnique({
      where: { id: serviceOrderId },
      select: {
        id: true,
        status: true,
        estimatedValue: true,
        clientId: true,
        deletedAt: true
      }
    });

    if (!serviceOrder || serviceOrder.deletedAt) {
      throw new NotFoundException(
        'Ordem de ServiÃ§o nÃ£o encontrada ou deletada.'
      );
    }

    if (serviceOrder.status !== 'COMPLETED') {
      throw new BadRequestException(
        `Nota Fiscal sÃ³ pode ser emitida para OS com status COMPLETED. ` +
        `Status atual: ${serviceOrder.status}. ` +
        `Complete a Ordem de ServiÃ§o antes de emitir a Nota Fiscal.`
      );
    }

    return {
      estimatedValue: serviceOrder.estimatedValue
        ? Number(serviceOrder.estimatedValue.toString())
        : null,
      clientId: serviceOrder.clientId,
      status: serviceOrder.status
    };
  }

  /**
   * Validar se Invoice jÃ¡ existe para ServiceOrder
   */
  async validateInvoiceNotExists(serviceOrderId: string): Promise<void> {
    const existingInvoice = await this.prisma.invoice.findUnique({
      where: {
        serviceOrderId: serviceOrderId
      }
    });

    if (existingInvoice) {
      throw new BadRequestException(
        'JÃ¡ existe uma Nota Fiscal para esta Ordem de ServiÃ§o. ' +
        'Uma ServiceOrder sÃ³ pode gerar uma Nota Fiscal. ' +
        `Invoice ID: ${existingInvoice.id}`
      );
    }
  }

  /**
   * Validar compatibilidade Contrato-Cliente
   */
  async validateContractMatchesClient(
    contractId: string,
    clientId: string
  ): Promise<void> {
    const contract = await this.prisma.contract.findFirst({
      where: {
        id: contractId,
        clientId: clientId,
        status: 'ACTIVE'
      }
    });

    if (!contract) {
      throw new BadRequestException(
        'Contrato nÃ£o pertence a este cliente ou estÃ¡ inativo. ' +
        'Verifique o ID do contrato ou associe um contrato vÃ¡lido.'
      );
    }
  }

  /**
   * Validar se ServiceOrder pode mudar de status
   */
  validateStatusTransition(
    currentStatus: string,
    newStatus: string
  ): void {
    const validTransitions: Record<string, string[]> = {
      'OPEN': ['UNDER_ANALYSIS', 'CANCELED'],
      'UNDER_ANALYSIS': ['WAITING_APPROVAL', 'OPEN', 'CANCELED'],
      'WAITING_APPROVAL': ['SCHEDULED', 'OPEN', 'CANCELED'],
      'SCHEDULED': ['IN_TRANSIT', 'CANCELED', 'PAUSED'],
      'IN_TRANSIT': ['IN_PROGRESS', 'WAITING_PARTS', 'WAITING_CUSTOMER', 'PAUSED', 'CANCELED'],
      'IN_PROGRESS': ['COMPLETED', 'PAUSED', 'WAITING_PARTS', 'WAITING_CUSTOMER', 'CANCELED'],
      'PAUSED': ['IN_PROGRESS', 'WAITING_PARTS', 'CANCELED'],
      'WAITING_PARTS': ['IN_PROGRESS', 'PAUSED', 'CANCELED'],
      'WAITING_CUSTOMER': ['IN_PROGRESS', 'PAUSED', 'CANCELED'],
      'COMPLETED': ['REOPENED'],
      'REOPENED': ['IN_PROGRESS', 'CANCELED'],
      'CANCELED': []
    };

    const allowedTransitions = validTransitions[currentStatus] || [];

    if (!allowedTransitions.includes(newStatus)) {
      throw new BadRequestException(
        `TransiÃ§Ã£o invÃ¡lida de ${currentStatus} para ${newStatus}. ` +
        `TransiÃ§Ãµes permitidas: ${allowedTransitions.join(', ')}.`
      );
    }
  }

  /**
   * Validar Schedule com TÃ©cnico e Time compatÃ­veis
   */
  async validateScheduleCompatibility(
    technicianId?: string,
    teamId?: string
  ): Promise<void> {
    if (!technicianId && !teamId) {
      return; // Ambos opcionais
    }

    if (technicianId && teamId) {
      // Se ambos fornecidos, validar compatibilidade
      await this.validateTechnicianInTeam(technicianId, teamId);
    } else if (technicianId) {
      // Se sÃ³ tÃ©cnico, validar se estÃ¡ ativo e vinculado a algum time
      const user = await this.prisma.user.findFirst({
        where: { id: technicianId, status: 'ACTIVE', deletedAt: null }
      });

      if (!user) {
        throw new BadRequestException('TÃ©cnico nÃ£o encontrado ou inativo.');
      }

      const teamMember = await this.prisma.teamMember.findFirst({
        where: {
          userId: technicianId,
          active: true
        }
      });

      if (!teamMember) {
        throw new BadRequestException(
          'TÃ©cnico nÃ£o estÃ¡ vinculado a nenhum time. ' +
          'Vincule o tÃ©cnico a um time antes de agendÃ¡-lo.'
        );
      }
    } else if (teamId) {
      // Se sÃ³ time, validar se estÃ¡ ativo
      await this.validateTeam(teamId);
    }
  }
}

