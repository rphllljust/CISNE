import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { CreateCostDto, UpdateCostDto } from '../../presentation/dto/create-cost.dto';

@Injectable()
export class CostsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateCostDto) {
    if (dto.valor <= 0) {
      throw new BadRequestException('Custo deve ser maior que zero');
    }

    return this.prisma.cost.create({
      data: {
        serviceOrderId: dto.serviceOrderId,
        contractId: dto.contractId,
        vehicleId: dto.vehicleId,
        driverId: dto.driverId,
        tipo: dto.tipo,
        descricao: dto.descricao,
        valor: dto.valor,
        metadadosJson: dto.metadadosJson,
      },
    });
  }

  async findAll(
    serviceOrderId?: string,
    contractId?: string,
    vehicleId?: string,
    driverId?: string
  ) {
    return this.prisma.cost.findMany({
      where: {
        ...(serviceOrderId && { serviceOrderId }),
        ...(contractId && { contractId }),
        ...(vehicleId && { vehicleId }),
        ...(driverId && { driverId }),
      },
      orderBy: { dataCusto: 'desc' },
    });
  }

  async findOne(id: string) {
    const cost = await this.prisma.cost.findUnique({ where: { id } });

    if (!cost) {
      throw new NotFoundException(`Custo não encontrado: ${id}`);
    }

    return cost;
  }

  async update(id: string, dto: UpdateCostDto) {
    await this.findOne(id);

    if (dto.valor && dto.valor <= 0) {
      throw new BadRequestException('Custo deve ser maior que zero');
    }

    return this.prisma.cost.update({
      where: { id },
      data: {
        descricao: dto.descricao,
        valor: dto.valor,
        metadadosJson: dto.metadadosJson,
      },
    });
  }

  async delete(id: string) {
    await this.findOne(id);
    return this.prisma.cost.delete({ where: { id } });
  }

  async getTotalByServiceOrder(serviceOrderId: string) {
    const costs = await this.prisma.cost.findMany({
      where: { serviceOrderId },
    });

    return costs.reduce((total, cost) => total + Number(cost.valor), 0);
  }

  async getTotalByContract(contractId: string) {
    const costs = await this.prisma.cost.findMany({
      where: { contractId },
    });

    return costs.reduce((total, cost) => total + Number(cost.valor), 0);
  }

  async getTotalByVehicle(vehicleId: string) {
    const costs = await this.prisma.cost.findMany({
      where: { vehicleId },
    });

    return costs.reduce((total, cost) => total + Number(cost.valor), 0);
  }

  async getTotalByDriver(driverId: string) {
    const costs = await this.prisma.cost.findMany({
      where: { driverId },
    });

    return costs.reduce((total, cost) => total + Number(cost.valor), 0);
  }
}
