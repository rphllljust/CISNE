import { Injectable, NotFoundException } from '@nestjs/common';
import { ContractStatus } from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';

@Injectable()
export class ContractsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.contract.findMany({
      include: {
        client: true,
        sla: true,
        services: true
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });
  }

  async findOne(id: string) {
    const contract = await this.prisma.contract.findUnique({
      where: { id },
      include: {
        client: true,
        sla: true,
        clientUnit: true,
        services: {
          include: {
            serviceType: true
          }
        },
        serviceOrders: true,
        invoices: true,
        measurements: true
      }
    });

    if (!contract) {
      throw new NotFoundException(`Contrato não encontrado: ${id}`);
    }

    return contract;
  }

  async create(dto: any) {
    return this.prisma.contract.create({
      data: {
        clientId: dto.clientId,
        slaId: dto.slaId ?? null,
        clientUnitId: dto.clientUnitId ?? null,
        code: dto.code,
        title: dto.title,
        status: dto.status ?? 'DRAFT',
        startDate: new Date(dto.startDate),
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        serviceScope: dto.serviceScope ?? null,
        monthlyQuota: dto.monthlyQuota ?? null,
        billingFrequency: dto.billingFrequency ?? null,
        billingDayOfMonth: dto.billingDayOfMonth ?? null,
        billingMonth: dto.billingMonth ?? null,
        monthlyValue: dto.monthlyValue ?? null,
        nextBillingDate: dto.nextBillingDate ? new Date(dto.nextBillingDate) : null,
        lastBilledAt: dto.lastBilledAt ? new Date(dto.lastBilledAt) : null,
        generateNfse: dto.generateNfse ?? false,
        generateBoleto: dto.generateBoleto ?? false,
        defaultTechnicianId: dto.defaultTechnicianId ?? null
      }
    });
  }

  async update(id: string, dto: any) {
    await this.findOne(id);

    return this.prisma.contract.update({
      where: { id },
      data: {
        clientId: dto.clientId,
        slaId: dto.slaId ?? undefined,
        clientUnitId: dto.clientUnitId ?? undefined,
        code: dto.code,
        title: dto.title,
        status: dto.status,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        serviceScope: dto.serviceScope,
        monthlyQuota: dto.monthlyQuota,
        billingFrequency: dto.billingFrequency,
        billingDayOfMonth: dto.billingDayOfMonth,
        billingMonth: dto.billingMonth,
        monthlyValue: dto.monthlyValue,
        nextBillingDate: dto.nextBillingDate ? new Date(dto.nextBillingDate) : undefined,
        lastBilledAt: dto.lastBilledAt ? new Date(dto.lastBilledAt) : undefined,
        generateNfse: dto.generateNfse,
        generateBoleto: dto.generateBoleto,
        defaultTechnicianId: dto.defaultTechnicianId
      }
    });
  }

  async updateStatus(id: string, status: ContractStatus) {
    await this.findOne(id);

    return this.prisma.contract.update({
      where: { id },
      data: { status }
    });
  }
}
