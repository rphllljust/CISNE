import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../../modules/audit/application/services/audit.service';

@Injectable()
export class ServiceOrderValidationService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService
  ) {}

  /**
   * Validar uma Ordem de Serviço (marcar como validada)
   */
  async validate(
    serviceOrderId: string,
    userId: string,
    reason?: string
  ) {
    const so = await this.prisma.serviceOrder.findUnique({
      where: { id: serviceOrderId },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        validatedAt: true,
      },
    });

    if (!so) {
      throw new NotFoundException(
        `Ordem de Serviço não encontrada: ${serviceOrderId}`
      );
    }

    if (so.status !== 'COMPLETED' && so.status !== 'REOPENED') {
      throw new BadRequestException(
        `Ordem de Serviço #${so.orderNumber} deve estar COMPLETED para ser validada. Status atual: ${so.status}`
      );
    }

    if (so.validatedAt) {
      throw new BadRequestException(
        `Ordem de Serviço #${so.orderNumber} já foi validada em ${so.validatedAt.toLocaleString(
          'pt-BR'
        )}`
      );
    }

    const updated = await this.prisma.serviceOrder.update({
      where: { id: serviceOrderId },
      data: {
        validatedAt: new Date(),
        validatedById: userId,
        internalNotes: reason
          ? `[VALIDADA] ${reason}`
          : '[VALIDADA] Sem motivo informado',
      },
      include: {
        client: { select: { name: true } },
        contract: { select: { code: true, title: true } },
      },
    });

    // Registrar auditoria
    await this.auditService.register({
      action: 'SERVICE_ORDER_VALIDATED',
      resource: 'ServiceOrder',
      resourceId: serviceOrderId,
      actorId: userId,
      before: { validatedAt: null, validatedById: null },
      after: { validatedAt: updated.validatedAt, validatedById: userId },
      metadata: { orderNumber: so.orderNumber, reason },
    });

    return updated;
  }

  /**
   * Rejeitar uma Ordem de Serviço
   */
  async reject(
    serviceOrderId: string,
    userId: string,
    rejectionReason: string
  ) {
    const so = await this.prisma.serviceOrder.findUnique({
      where: { id: serviceOrderId },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        rejectedAt: true,
      },
    });

    if (!so) {
      throw new NotFoundException(
        `Ordem de Serviço não encontrada: ${serviceOrderId}`
      );
    }

    if (so.status !== 'COMPLETED' && so.status !== 'REOPENED') {
      throw new BadRequestException(
        `Ordem de Serviço #${so.orderNumber} deve estar COMPLETED para ser rejeitada. Status atual: ${so.status}`
      );
    }

    if (so.rejectedAt) {
      throw new BadRequestException(
        `Ordem de Serviço #${so.orderNumber} já foi rejeitada em ${so.rejectedAt.toLocaleString(
          'pt-BR'
        )}`
      );
    }

    const updated = await this.prisma.serviceOrder.update({
      where: { id: serviceOrderId },
      data: {
        rejectedAt: new Date(),
        rejectedById: userId,
        rejectionReason,
        status: 'REOPENED',
      },
      include: {
        client: { select: { name: true } },
      },
    });

    // Registrar auditoria
    await this.auditService.register({
      action: 'SERVICE_ORDER_REJECTED',
      resource: 'ServiceOrder',
      resourceId: serviceOrderId,
      actorId: userId,
      before: { status: so.status },
      after: { status: 'REOPENED' },
      metadata: { orderNumber: so.orderNumber, rejectionReason },
    });

    return updated;
  }

  /**
   * Registrar custo real da OS
   */
  async registerCost(
    serviceOrderId: string,
    userId: string,
    costValue: number,
    description?: string
  ) {
    const so = await this.prisma.serviceOrder.findUnique({
      where: { id: serviceOrderId },
      select: { id: true, orderNumber: true, costValue: true },
    });

    if (!so) {
      throw new NotFoundException(
        `Ordem de Serviço não encontrada: ${serviceOrderId}`
      );
    }

    if (costValue < 0) {
      throw new BadRequestException('Custo não pode ser negativo');
    }

    // Atualizar custo da OS
    const updated = await this.prisma.serviceOrder.update({
      where: { id: serviceOrderId },
      data: {
        costValue,
        internalNotes: description
          ? `[CUSTO] ${description}`
          : '[CUSTO] Registrado',
      },
    });

    // Criar registro de custo
    await this.prisma.cost.create({
      data: {
        serviceOrderId,
        tipo: 'OUTRO' as any,
        descricao: description || 'Custo da OS',
        valor: costValue,
      },
    });

    // Registrar auditoria
    await this.auditService.register({
      action: 'SERVICE_ORDER_COST_REGISTERED',
      resource: 'ServiceOrder',
      resourceId: serviceOrderId,
      actorId: userId,
      before: { costValue: so.costValue },
      after: { costValue },
      metadata: { orderNumber: so.orderNumber, description },
    });

    return updated;
  }

  /**
   * Calcular lucro/prejuízo da OS
   */
  async calculateProfit(serviceOrderId: string) {
    const so = await this.prisma.serviceOrder.findUnique({
      where: { id: serviceOrderId },
      include: {
        invoice: { select: { netAmount: true } },
        costs: { select: { valor: true } },
      },
    }) as any;

    if (!so) {
      throw new NotFoundException(
        `Ordem de Serviço não encontrada: ${serviceOrderId}`
      );
    }

    const revenue = so.invoice ? Number(so.invoice.netAmount) : 0;
    const costs = so.costs.reduce((sum: number, c: any) => sum + Number(c.valor), 0);
    const profit = revenue - costs;
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

    return {
      serviceOrderId,
      orderNumber: so.orderNumber,
      revenue,
      costs,
      profit,
      margin: parseFloat(margin.toFixed(2)),
      status: so.status,
      invoiced: !!so.invoice,
    };
  }
}
