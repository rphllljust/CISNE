import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { CreateGlossDto, UpdateGlossDto } from '../../presentation/dto/create-gloss.dto';

@Injectable()
export class GlossService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateGlossDto) {
    // Validar valores
    if (dto.valorAprovado > dto.valorCobrado) {
      throw new BadRequestException(
        'Valor aprovado não pode ser maior que valor cobrado'
      );
    }

    return this.prisma.gloss.create({
      data: {
        measurementId: dto.measurementId,
        serviceOrderId: dto.serviceOrderId,
        valorCobrado: dto.valorCobrado,
        valorAprovado: dto.valorAprovado,
        motivo: dto.motivo,
        status: 'PENDENTE',
      },
    });
  }

  async findAll(measurementId?: string, status?: string) {
    return this.prisma.gloss.findMany({
      where: {
        ...(measurementId && { measurementId }),
        ...(status && { status }),
      },
      orderBy: { dataCriacao: 'desc' },
    });
  }

  async findOne(id: string) {
    const gloss = await this.prisma.gloss.findUnique({ where: { id } });

    if (!gloss) {
      throw new NotFoundException(`Glosa não encontrada: ${id}`);
    }

    return gloss;
  }

  async update(id: string, dto: UpdateGlossDto) {
    const gloss = await this.findOne(id);

    if (gloss.status !== 'PENDENTE') {
      throw new BadRequestException(
        `Glosa não pode ser alterada. Status: ${gloss.status}`
      );
    }

    return this.prisma.gloss.update({
      where: { id },
      data: {
        valorAprovado: dto.valorAprovado ?? gloss.valorAprovado,
        motivo: dto.motivo ?? gloss.motivo,
      },
    });
  }

  async approve(id: string) {
    const gloss = await this.findOne(id);

    return this.prisma.gloss.update({
      where: { id },
      data: { status: 'APROVADA', dataAprovacao: new Date() },
    });
  }
}
