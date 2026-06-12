import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import {
  makeContract,
  makeContractService,
  makeServiceType
} from '../../../../test/factories/critical-modules.factory';

import { ContractServicesService } from './contract-services.service';

describe('ContractServicesService', () => {
  let service: ContractServicesService;

  const prismaMock = {
    contract: {
      findUnique: jest.fn()
    },
    serviceType: {
      findUnique: jest.fn()
    },
    contractService: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn()
    }
  } as any;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        ContractServicesService,
        { provide: PrismaService, useValue: prismaMock }
      ]
    }).compile();

    service = module.get(ContractServicesService);
  });

  it('deve lançar erro quando contrato nao existir', async () => {
    prismaMock.contract.findUnique.mockResolvedValue(null);

      await expect(
        service.create('missing', {
          contractId: 'missing',
          serviceTypeId: 'service-type-1',
          precoCobrado: 100,
          unidade: 'HORA' as any
        })
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deve bloquear servico contratado duplicado', async () => {
    prismaMock.contract.findUnique.mockResolvedValue(makeContract());
    prismaMock.serviceType.findUnique.mockResolvedValue(makeServiceType());
    prismaMock.contractService.findUnique.mockResolvedValue(makeContractService());

      await expect(
        service.create('contract-1', {
          contractId: 'contract-1',
          serviceTypeId: 'service-type-1',
          precoCobrado: 100,
          unidade: 'HORA' as any
        })
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('deve criar servico contratado com include do tipo', async () => {
    prismaMock.contract.findUnique.mockResolvedValue(makeContract());
    prismaMock.serviceType.findUnique.mockResolvedValue(makeServiceType());
    prismaMock.contractService.findUnique.mockResolvedValue(null);
    prismaMock.contractService.create.mockResolvedValue(
      makeContractService({ id: 'contract-service-2' })
    );

    const result = await service.create('contract-1', {
      contractId: 'contract-1',
      serviceTypeId: 'service-type-1',
      precoCobrado: 120,
      unidade: 'HORA' as any,
      quantidade: 3
    });

    expect(prismaMock.contractService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          contractId: 'contract-1',
          serviceTypeId: 'service-type-1',
          ativo: true
        })
      })
    );
    expect(result.id).toBe('contract-service-2');
  });

  it('deve calcular valor mensal total', async () => {
    prismaMock.contractService.findMany.mockResolvedValue([
      makeContractService({ precoCobrado: 100, quantidade: 2 }),
      makeContractService({ precoCobrado: 50, quantidade: null })
    ]);

    const total = await service.calculateTotalMonthlyValue('contract-1');

    expect(total).toBe(250);
  });

  it('deve inativar servico contratado ao excluir', async () => {
    prismaMock.contractService.findUnique.mockResolvedValue(makeContractService());
    prismaMock.contractService.update.mockResolvedValue(makeContractService({ ativo: false }));

    await service.delete('contract-service-1');

    expect(prismaMock.contractService.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'contract-service-1' },
        data: { ativo: false }
      })
    );
  });
});
