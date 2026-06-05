import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';

import { BusinessRulesService } from '../../../../common/services/business-rules.service';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../../modules/audit/application/services/audit.service';
import {
  ApproveMeasurementDto,
  ApprovePartialMeasurementDto,
  CreateMeasurementDto,
  RejectMeasurementDto
} from '../../presentation/dto/create-measurement.dto';

@Injectable()
export class MeasurementsService {
  constructor(
    private prisma: PrismaService,
    private businessRules: BusinessRulesService,
    private auditService: AuditService
  ) {}

  /**
   * Criar nova medição mensal
   */
  async create(contractId: string, dto: CreateMeasurementDto, userId: string) {
    // Validar contrato
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
    });

    if (!contract) {
      throw new NotFoundException(`Contrato não encontrado: ${contractId}`);
    }

    // Se serviceOrderIds fornecidas, validar que são válidas
    if (dto.serviceOrderIds && dto.serviceOrderIds.length > 0) {
      await this.businessRules.validateMeasurementHasValidServiceOrders(
        dto.serviceOrderIds
      );
    } else {
      // Buscar todas as OS do contrato no período
      const serviceOrders = await this.prisma.serviceOrder.findMany({
        where: {
          contractId,
          completedAt: {
            gte: new Date(dto.dataInicio),
            lte: new Date(dto.dataFim),
          },
          status: { in: ['COMPLETED', 'REOPENED'] },
        },
        select: { id: true, orderNumber: true, estimatedValue: true },
      });

      if (serviceOrders.length === 0) {
        throw new BadRequestException(
          `Nenhuma ordem de serviço completa encontrada para o período`
        );
      }

      dto.serviceOrderIds = serviceOrders.map((so) => so.id);
    }

    // Calcular valor total das OS
    const serviceOrders = await this.prisma.serviceOrder.findMany({
      where: { id: { in: dto.serviceOrderIds } },
      select: { id: true, orderNumber: true, estimatedValue: true },
    });

    const valorTotal = serviceOrders.reduce((sum, so) => {
      return sum + (Number(so.estimatedValue) || 0);
    }, 0);

    // Criar medição
    const measurement = await this.prisma.measurement.create({
      data: {
        contractId,
        clientUnitId: dto.clientUnitId,
        mesPreparo: new Date(dto.dataInicio),
        mesReferencia: new Date(dto.dataInicio),
        dataInicio: new Date(dto.dataInicio),
        dataFim: new Date(dto.dataFim),
        status: 'EM_PREPARACAO',
        valorTotal,
        observacoes: dto.observacoes,
      },
    });

    // Criar items da medição
    for (const so of serviceOrders) {
      await this.prisma.measurementItem.create({
        data: {
          measurementId: measurement.id,
          serviceOrderId: so.id,
          quantity: 1,
          unit: 'FIXO',
          pricePerUnit: Number(so.estimatedValue) || 0,
          totalPrice: Number(so.estimatedValue) || 0,
          serviceOrderNum: so.orderNumber,
        },
      });
    }

    // Auditoria
    await this.auditService.register({
      action: 'MEASUREMENT_CREATED',
      resource: 'Measurement',
      resourceId: measurement.id,
      actorId: userId,
      after: { status: 'EM_PREPARACAO', valorTotal },
      metadata: { contractId, serviceOrderCount: serviceOrders.length },
    });

    return this.findOne(measurement.id);
  }

  async findAll(contractId?: string) {
    return this.prisma.measurement.findMany({
      where: contractId ? { contractId } : {},
      include: { items: true },
      orderBy: { mesPreparo: 'desc' },
    });
  }

  async findOne(id: string) {
    const measurement = await this.prisma.measurement.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!measurement) {
      throw new NotFoundException(`Medição não encontrada: ${id}`);
    }

    return measurement;
  }

  /**
   * Enviar medição para cliente
   */
  async send(id: string, userId: string) {
    const measurement = await this.findOne(id);

    if (measurement.status !== 'EM_PREPARACAO') {
      throw new BadRequestException(
        `Medição já foi enviada. Status atual: ${measurement.status}`
      );
    }

    const updated = await this.prisma.measurement.update({
      where: { id },
      data: {
        status: 'ENVIADA',
        dataEnvio: new Date(),
      },
    });

    await this.auditService.register({
      action: 'MEASUREMENT_SENT',
      resource: 'Measurement',
      resourceId: id,
      actorId: userId,
      before: { status: 'EM_PREPARACAO' },
      after: { status: 'ENVIADA' },
    });

    return updated;
  }

  /**
   * Aprovar medição total
   */
  async approve(id: string, dto: ApproveMeasurementDto, userId: string) {
    const measurement = await this.findOne(id);

    if (measurement.status !== 'ENVIADA') {
      throw new BadRequestException(
        `Medição deve estar ENVIADA para aprovar. Status atual: ${measurement.status}`
      );
    }

    const valorTotal = Number(measurement.valorTotal);
    const valorAprovado = dto.valorAprovado || valorTotal;

    await this.businessRules.validateMeasurementApprovedValue(
      valorTotal,
      valorAprovado
    );

    const updated = await this.prisma.measurement.update({
      where: { id },
      data: {
        status: 'APROVADA',
        valorAprovado,
        dataAprovacao: new Date(),
      },
    });

    await this.auditService.register({
      action: 'MEASUREMENT_APPROVED',
      resource: 'Measurement',
      resourceId: id,
      actorId: userId,
      before: { status: 'ENVIADA', valorAprovado: null },
      after: { status: 'APROVADA', valorAprovado },
    });

    return updated;
  }

  /**
   * Aprovar medição parcialmente (com glosa)
   */
  async approvePartial(
    id: string,
    dto: ApprovePartialMeasurementDto,
    userId: string
  ) {
    const measurement = await this.findOne(id);

    if (measurement.status !== 'ENVIADA') {
      throw new BadRequestException(
        `Medição deve estar ENVIADA para aprovar. Status atual: ${measurement.status}`
      );
    }

    const valorTotal = Number(measurement.valorTotal);
    const valorAprovado = dto.valorAprovado || valorTotal;

    await this.businessRules.validateMeasurementApprovedValue(
      valorTotal,
      valorAprovado
    );

    const updated = await this.prisma.measurement.update({
      where: { id },
      data: {
        status: 'APROVADA_PARCIALMENTE',
        valorAprovado,
        dataAprovacao: new Date(),
      },
    });

    // Criar glosa
    const valorGlosado = valorTotal - valorAprovado;
    await this.prisma.gloss.create({
      data: {
        measurementId: id,
        valorCobrado: valorTotal,
        valorAprovado,
        motivo: dto.motivoRejeicao,
      },
    });

    await this.auditService.register({
      action: 'MEASUREMENT_APPROVED_PARTIAL',
      resource: 'Measurement',
      resourceId: id,
      actorId: userId,
      before: { status: 'ENVIADA' },
      after: { status: 'APROVADA_PARCIALMENTE', valorAprovado },
      metadata: { valorGlosado },
    });

    return updated;
  }

  /**
   * Rejeitar medição
   */
  async reject(id: string, dto: RejectMeasurementDto, userId: string) {
    const measurement = await this.findOne(id);

    if (measurement.status !== 'ENVIADA') {
      throw new BadRequestException(
        `Medição deve estar ENVIADA para rejeitar. Status atual: ${measurement.status}`
      );
    }

    const updated = await this.prisma.measurement.update({
      where: { id },
      data: {
        status: 'REJEITADA',
        motivoRejeicao: dto.motivoRejeicao,
        dataRejeicao: new Date(),
      },
    });

    await this.auditService.register({
      action: 'MEASUREMENT_REJECTED',
      resource: 'Measurement',
      resourceId: id,
      actorId: userId,
      before: { status: 'ENVIADA' },
      after: { status: 'REJEITADA' },
      metadata: { motivo: dto.motivoRejeicao },
    });

    return updated;
  }

  /**
   * Gerar fatura da medição
   */
  async invoice(id: string, userId: string) {
    const measurement = await this.findOne(id);

    if (measurement.status !== 'APROVADA' && measurement.status !== 'APROVADA_PARCIALMENTE') {
      throw new BadRequestException(
        `Medição deve estar APROVADA para gerar fatura. Status atual: ${measurement.status}`
      );
    }

    // TODO: Implementar geração de fatura
    // Será criada integrando com Invoice module

    return {
      message: 'Fatura será gerada em breve',
      measurementId: id,
    };
  }
}
