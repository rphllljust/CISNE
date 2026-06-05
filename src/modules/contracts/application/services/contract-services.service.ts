import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { CreateContractServiceDto, UpdateContractServiceDto } from '../../presentation/dto/create-contract-service.dto';

@Injectable()
export class ContractServicesService {
  constructor(private prisma: PrismaService) {}

  async create(contractId: string, dto: CreateContractServiceDto) {
    // Validar que contrato existe
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
    });

    if (!contract) {
      throw new NotFoundException(`Contrato não encontrado: ${contractId}`);
    }

    // Validar que service type existe
    const serviceType = await this.prisma.serviceType.findUnique({
      where: { id: dto.serviceTypeId },
    });

    if (!serviceType) {
      throw new NotFoundException(`Tipo de serviço não encontrado: ${dto.serviceTypeId}`);
    }

    // Validar que não existe serviço duplicado
    const existing = await this.prisma.contractService.findUnique({
      where: {
        contractId_serviceTypeId: {
          contractId,
          serviceTypeId: dto.serviceTypeId,
        },
      },
    });

    if (existing) {
      throw new BadRequestException(
        `Este serviço já está contratado: ${serviceType.name}`
      );
    }

    return this.prisma.contractService.create({
      data: {
        contractId,
        serviceTypeId: dto.serviceTypeId,
        precoCobrado: dto.precoCobrado,
        unidade: dto.unidade,
        quantidade: dto.quantidade,
        observacoes: dto.observacoes,
        ativo: true,
      },
      include: {
        serviceType: true,
      },
    });
  }

  async findByContract(contractId: string) {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
    });

    if (!contract) {
      throw new NotFoundException(`Contrato não encontrado: ${contractId}`);
    }

    return this.prisma.contractService.findMany({
      where: { contractId, ativo: true },
      include: {
        serviceType: {
          select: {
            id: true,
            name: true,
            code: true,
            description: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string) {
    const service = await this.prisma.contractService.findUnique({
      where: { id },
      include: {
        serviceType: true,
      },
    });

    if (!service) {
      throw new NotFoundException(`Serviço contratado não encontrado: ${id}`);
    }

    return service;
  }

  async update(id: string, dto: UpdateContractServiceDto) {
    const service = await this.findOne(id);

    return this.prisma.contractService.update({
      where: { id },
      data: {
        precoCobrado: dto.precoCobrado ?? service.precoCobrado,
        quantidade: dto.quantidade ?? service.quantidade,
        observacoes: dto.observacoes ?? service.observacoes,
      },
      include: {
        serviceType: true,
      },
    });
  }

  async delete(id: string) {
    await this.findOne(id);

    return this.prisma.contractService.update({
      where: { id },
      data: { ativo: false },
    });
  }

  async calculateTotalMonthlyValue(contractId: string): Promise<number> {
    const services = await this.prisma.contractService.findMany({
      where: { contractId, ativo: true },
    });

    return services.reduce((total, service) => {
      const quantity = service.quantidade || 1;
      return total + Number(service.precoCobrado) * quantity;
    }, 0);
  }
}
