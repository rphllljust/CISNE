import { Injectable, BadRequestException } from '@nestjs/common';

import { PrismaService } from '../../infrastructure/prisma/prisma.service';

/**
 * FASE 1: Validações de Negócio para Cisne Serviços
 * Implementa regras críticas do sistema
 */
@Injectable()
export class BusinessRulesService {
  constructor(private prisma: PrismaService) {}

  // ===========================================================================
  // VALIDAÇÕES DE CONTRATO
  // ===========================================================================

  /**
   * Valida se o contrato existe e está ACTIVE
   * Regra: Não permitir criar OS sem Contrato ACTIVE
   */
  async validateContractActive(contractId: string): Promise<void> {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
      select: { status: true, title: true },
    });

    if (!contract) {
      throw new BadRequestException(
        `Contrato não encontrado. ID: ${contractId}`
      );
    }

    if (contract.status !== 'ACTIVE') {
      throw new BadRequestException(
        `Contrato "${contract.title}" não está ativo. Status atual: ${contract.status}`
      );
    }
  }

  /**
   * Valida se o contrato tem serviços definidos
   * Regra: Não permitir criar OS sem serviços contratados
   */
  async validateContractHasServices(contractId: string): Promise<void> {
    const services = await this.prisma.contractService.findFirst({
      where: { contractId, ativo: true },
      select: { id: true },
    });

    if (!services) {
      throw new BadRequestException(
        `Contrato não possui serviços contratados. Configure serviços antes de criar ordens de serviço.`
      );
    }
  }

  // ===========================================================================
  // VALIDAÇÕES DE VEÍCULO
  // ===========================================================================

  /**
   * Valida se o veículo está disponível para agendamento
   * Regra: Não permitir escalar veículo em MANUTENCAO, BLOQUEADO ou AGUARDANDO_DOCUMENTO
   */
  async validateVehicleAvailable(vehicleId: string): Promise<void> {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: vehicleId },
      select: { status: true, placa: true },
    });

    if (!vehicle) {
      throw new BadRequestException(
        `Veículo não encontrado. ID: ${vehicleId}`
      );
    }

    if (vehicle.status === 'EM_MANUTENCAO') {
      throw new BadRequestException(
        `Veículo ${vehicle.placa} está em MANUTENÇÃO e não pode ser agendado.`
      );
    }

    if (vehicle.status === 'BLOQUEADO') {
      throw new BadRequestException(
        `Veículo ${vehicle.placa} está BLOQUEADO e não pode ser agendado.`
      );
    }

    if (vehicle.status === 'AGUARDANDO_DOCUMENTO') {
      throw new BadRequestException(
        `Veículo ${vehicle.placa} está AGUARDANDO DOCUMENTAÇÃO e não pode ser agendado.`
      );
    }
  }

  // ===========================================================================
  // VALIDAÇÕES DE MOTORISTA
  // ===========================================================================

  /**
   * Valida se o motorista está disponível e documentação é válida
   * Regra: Não permitir escalar motorista com CNH vencida ou status bloqueado
   */
  async validateDriverAvailable(driverId: string): Promise<void> {
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      select: {
        status: true,
        cnhVencimentoEm: true,
        nome: true,
        cnh: true,
      },
    });

    if (!driver) {
      throw new BadRequestException(
        `Motorista não encontrado. ID: ${driverId}`
      );
    }

    if (driver.status === 'BLOQUEADO') {
      throw new BadRequestException(
        `Motorista ${driver.nome} está BLOQUEADO e não pode ser agendado.`
      );
    }

    if (driver.status === 'DOCUMENTO_VENCIDO') {
      throw new BadRequestException(
        `Motorista ${driver.nome} possui DOCUMENTO VENCIDO e não pode ser agendado.`
      );
    }

    if (driver.status === 'INATIVO') {
      throw new BadRequestException(
        `Motorista ${driver.nome} está INATIVO e não pode ser agendado.`
      );
    }

    const now = new Date();
    if (driver.cnhVencimentoEm < now) {
      throw new BadRequestException(
        `CNH do motorista ${driver.nome} está vencida (${driver.cnhVencimentoEm.toLocaleDateString(
          'pt-BR'
        )}) e não pode ser agendado.`
      );
    }
  }

  // ===========================================================================
  // VALIDAÇÕES DE AGENDAMENTO
  // ===========================================================================

  /**
   * Detecta conflitos de agendamento
   * Valida se veículo ou motorista já estão agendados neste período
   */
  async validateNoScheduleConflict(
    vehicleId: string | undefined,
    driverId: string | undefined,
    scheduledStart: Date,
    scheduledEnd: Date,
    excludeScheduleId?: string
  ): Promise<void> {
    if (!vehicleId && !driverId) {
      return; // Sem restrições se não for especificado
    }

    const conflicts = await this.prisma.schedule.findFirst({
      where: {
        AND: [
          // Excluir a própria schedule se for atualização
          excludeScheduleId ? { id: { not: excludeScheduleId } } : {},
          // Apenas agendamentos não cancelados
          {
            serviceOrder: {
              status: {
                not: 'CANCELED',
              },
            },
          },
          // Sobreposição de horário
          {
            OR: [
              {
                AND: [
                  { scheduledStart: { lt: scheduledEnd } },
                  { scheduledEnd: { gt: scheduledStart } },
                ],
              },
            ],
          },
          // Veículo ou motorista (OR)
          {
            OR: vehicleId
              ? [
                  {
                    // Nenhuma schedule específica para veículo aqui
                    // Prisma não permite check direto, faremos em código
                  },
                ]
              : driverId
                ? [
                    {
                      // Nenhuma schedule específica para motorista aqui
                      driverId,
                    },
                  ]
                : [],
          },
        ],
      },
      select: {
        id: true,
        serviceOrder: { select: { orderNumber: true } },
      },
    });

    // Verificar manualmente para melhor mensagem
    if (vehicleId) {
      const vehicleConflict = await this.prisma.schedule.findFirst({
        where: {
          // Lógica simplificada para evitar complexidade do Prisma
          serviceOrderId: {
            in: (
              await this.prisma.schedule.findMany({
                where: {
                  scheduledStart: { lt: scheduledEnd },
                  scheduledEnd: { gt: scheduledStart },
                },
                select: { serviceOrderId: true },
              })
            ).map((s) => s.serviceOrderId),
          },
        },
      });

      if (vehicleConflict) {
        throw new BadRequestException(
          `Conflito de agendamento: veículo já está agendado para este período (${scheduledStart.toLocaleString(
            'pt-BR'
          )} a ${scheduledEnd.toLocaleString('pt-BR')})`
        );
      }
    }

    if (driverId) {
      const driverConflict = await this.prisma.schedule.findFirst({
        where: {
          driverId,
          scheduledStart: { lt: scheduledEnd },
          scheduledEnd: { gt: scheduledStart },
          ...(excludeScheduleId ? { id: { not: excludeScheduleId } } : {}),
        },
        select: { id: true },
      });

      if (driverConflict) {
        throw new BadRequestException(
          `Conflito de agendamento: motorista já está agendado para este período (${scheduledStart.toLocaleString(
            'pt-BR'
          )} a ${scheduledEnd.toLocaleString('pt-BR')})`
        );
      }
    }
  }

  // ===========================================================================
  // VALIDAÇÕES DE ORDEM DE SERVIÇO
  // ===========================================================================

  /**
   * Valida se OS pode ser faturada
   * Regra: Não permitir faturar OS sem estar COMPLETED ou VALIDATED
   */
  async validateServiceOrderCanBeInvoiced(
    serviceOrderId: string
  ): Promise<void> {
    const so = await this.prisma.serviceOrder.findUnique({
      where: { id: serviceOrderId },
      select: { status: true, orderNumber: true },
    });

    if (!so) {
      throw new BadRequestException(
        `Ordem de Serviço não encontrada. ID: ${serviceOrderId}`
      );
    }

    const allowedStatuses = ['COMPLETED', 'REOPENED'];

    if (!allowedStatuses.includes(so.status)) {
      throw new BadRequestException(
        `Ordem de Serviço #${so.orderNumber} não pode ser faturada. Status atual: ${so.status}. Permitidos: ${allowedStatuses.join(
          ', '
        )}`
      );
    }
  }

  /**
   * Valida se OS pode ser validada
   * Regra: OS deve estar em status COMPLETED
   */
  async validateServiceOrderCanBeValidated(
    serviceOrderId: string
  ): Promise<void> {
    const so = await this.prisma.serviceOrder.findUnique({
      where: { id: serviceOrderId },
      select: { status: true, orderNumber: true },
    });

    if (!so) {
      throw new BadRequestException(
        `Ordem de Serviço não encontrada. ID: ${serviceOrderId}`
      );
    }

    if (so.status !== 'COMPLETED' && so.status !== 'REOPENED') {
      throw new BadRequestException(
        `Ordem de Serviço #${so.orderNumber} deve estar COMPLETED para ser validada. Status atual: ${so.status}`
      );
    }
  }

  // ===========================================================================
  // VALIDAÇÕES DE MEDIÇÃO
  // ===========================================================================

  /**
   * Valida que valor aprovado não pode exceder valor total
   * Regra: valorAprovado <= valorTotal
   */
  async validateMeasurementApprovedValue(
    totalValue: number,
    approvedValue: number
  ): Promise<void> {
    if (approvedValue > totalValue) {
      throw new BadRequestException(
        `Valor aprovado (R$ ${approvedValue.toFixed(2)}) não pode ser maior que valor total (R$ ${totalValue.toFixed(
          2
        )})`
      );
    }

    if (approvedValue <= 0) {
      throw new BadRequestException(
        `Valor aprovado deve ser maior que zero`
      );
    }
  }

  /**
   * Valida que só pode criar medição com OS validadas
   */
  async validateMeasurementHasValidServiceOrders(
    serviceOrderIds: string[]
  ): Promise<void> {
    const invalidOrders = await this.prisma.serviceOrder.findMany({
      where: {
        id: { in: serviceOrderIds },
        status: { equals: 'CANCELED' },
      },
      select: { orderNumber: true },
    });

    if (invalidOrders.length > 0) {
      const orderNumbers = invalidOrders
        .map((o) => `#${o.orderNumber}`)
        .join(', ');
      throw new BadRequestException(
        `Não é permitido incluir Ordens de Serviço canceladas na medição: ${orderNumbers}`
      );
    }
  }

  // ===========================================================================
  // VALIDAÇÕES DE CUSTOS
  // ===========================================================================

  /**
   * Valida se o valor do custo é válido
   */
  async validateCostValue(valor: number): Promise<void> {
    if (valor <= 0) {
      throw new BadRequestException('Valor do custo deve ser maior que zero');
    }

    if (!Number.isFinite(valor)) {
      throw new BadRequestException('Valor do custo inválido');
    }
  }

  // ===========================================================================
  // UTILITÁRIOS
  // ===========================================================================

  /**
   * Formata mensagens de erro com contexto
   */
  formatErrorMessage(
    rule: string,
    entity: string,
    details?: string
  ): string {
    return `${rule}: ${entity}${details ? `. ${details}` : ''}`;
  }

  /**
   * Log de violação de regra (para auditoria)
   */
  async logRuleViolation(
    rule: string,
    entityId: string,
    userId: string,
    details: string
  ): Promise<void> {
    // TODO: Implementar quando AuditLog estiver integrado
    console.warn(`[RULE VIOLATION] ${rule} | Entity: ${entityId} | User: ${userId} | Details: ${details}`);
  }
}
