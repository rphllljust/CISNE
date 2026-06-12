import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { makeContract } from '../../../../test/factories/critical-modules.factory';

import { ContractsService } from './contracts.service';

describe('ContractsService', () => {
  let service: ContractsService;

  const prismaMock = {
    contract: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    }
  } as any;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        ContractsService,
        { provide: PrismaService, useValue: prismaMock }
      ]
    }).compile();

    service = module.get(ContractsService);
  });

  it('deve listar contratos com relacoes principais', async () => {
    prismaMock.contract.findMany.mockResolvedValue([makeContract()]);

    const result = await service.findAll();

    expect(prismaMock.contract.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          client: true,
          sla: true,
          services: true
        })
      })
    );
    expect(result).toHaveLength(1);
  });

  it('deve lançar erro quando contrato nao existir', async () => {
    prismaMock.contract.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deve criar contrato convertendo datas e aplicando defaults', async () => {
    prismaMock.contract.create.mockResolvedValue(makeContract({ id: 'contract-2' }));

    const result = await service.create({
      clientId: 'client-1',
      code: 'CTR-002',
      title: 'Contrato novo',
      startDate: '2024-03-01',
      endDate: '2024-12-31',
      monthlyValue: 1000
    });

    expect(prismaMock.contract.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          clientId: 'client-1',
          code: 'CTR-002',
          title: 'Contrato novo',
          status: 'DRAFT',
          generateNfse: false,
          generateBoleto: false
        })
      })
    );
    expect(result.id).toBe('contract-2');
  });

  it('deve atualizar contrato existente', async () => {
    prismaMock.contract.findUnique.mockResolvedValue(makeContract());
    prismaMock.contract.update.mockResolvedValue(makeContract({ title: 'Contrato atualizado' }));

    const result = await service.update('contract-1', {
      title: 'Contrato atualizado',
      monthlyQuota: 20
    });

    expect(prismaMock.contract.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'contract-1' },
        data: expect.objectContaining({
          title: 'Contrato atualizado',
          monthlyQuota: 20
        })
      })
    );
    expect(result.title).toBe('Contrato atualizado');
  });

  it('deve atualizar status do contrato', async () => {
    prismaMock.contract.findUnique.mockResolvedValue(makeContract());
    prismaMock.contract.update.mockResolvedValue(makeContract({ status: 'ACTIVE' }));

    const result = await service.updateStatus('contract-1', 'ACTIVE');

    expect(result.status).toBe('ACTIVE');
    expect(prismaMock.contract.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'contract-1' },
        data: { status: 'ACTIVE' }
      })
    );
  });
});
