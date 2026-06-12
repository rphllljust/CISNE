import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { makeCost } from '../../../../test/factories/critical-modules.factory';

import { CostsService } from './costs.service';

describe('CostsService', () => {
  let service: CostsService;

  const prismaMock = {
    cost: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn()
    }
  } as any;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        CostsService,
        { provide: PrismaService, useValue: prismaMock }
      ]
    }).compile();

    service = module.get(CostsService);
  });

  it('deve criar custo quando valor for valido', async () => {
    prismaMock.cost.create.mockResolvedValue(makeCost());

    const result = await service.create({
      tipo: 'MANUTENCAO' as any,
      descricao: 'Troca de oleo',
      valor: 150,
      serviceOrderId: 'so-1'
    });

    expect(prismaMock.cost.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tipo: 'MANUTENCAO',
          valor: 150
        })
      })
    );
    expect(result.id).toBe('cost-1');
  });

  it('deve rejeitar custo com valor invalido', async () => {
    await expect(
      service.create({
        tipo: 'MANUTENCAO' as any,
        descricao: 'Invalido',
        valor: 0
      })
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('deve lançar erro quando custo nao existir', async () => {
    prismaMock.cost.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deve atualizar custo validando valor', async () => {
    prismaMock.cost.findUnique.mockResolvedValue(makeCost());
    prismaMock.cost.update.mockResolvedValue(makeCost({ descricao: 'Atualizado' }));

    const result = await service.update('cost-1', {
      descricao: 'Atualizado',
      valor: 200
    });

    expect(prismaMock.cost.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'cost-1' },
        data: expect.objectContaining({
          descricao: 'Atualizado',
          valor: 200
        })
      })
    );
    expect(result.descricao).toBe('Atualizado');
  });

  it('deve rejeitar update com valor menor ou igual a zero', async () => {
    prismaMock.cost.findUnique.mockResolvedValue(makeCost());

    await expect(
      service.update('cost-1', {
        valor: -1
      })
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('deve somar custos por ordem de servico', async () => {
    prismaMock.cost.findMany.mockResolvedValue([
      makeCost({ valor: 100 }),
      makeCost({ valor: 250 })
    ]);

    const total = await service.getTotalByServiceOrder('so-1');

    expect(total).toBe(350);
  });

  it('deve excluir custo existente', async () => {
    prismaMock.cost.findUnique.mockResolvedValue(makeCost());
    prismaMock.cost.delete.mockResolvedValue(makeCost());

    await service.delete('cost-1');

    expect(prismaMock.cost.delete).toHaveBeenCalledWith({ where: { id: 'cost-1' } });
  });
});
