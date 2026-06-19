import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { createGuardedControllerTestProviders } from '../../../../test/guarded-controller-test-providers';

import { DriversController } from './drivers.controller';

describe('DriversController', () => {
  let controller: DriversController;

  const prismaMock = {
    driver: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    }
  } as any;
  const { providers } = createGuardedControllerTestProviders();

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      controllers: [DriversController],
      providers: [{ provide: PrismaService, useValue: prismaMock }, ...providers]
    }).compile();

    controller = module.get(DriversController);
  });

  it('deve listar motoristas filtrando por status', async () => {
    prismaMock.driver.findMany.mockResolvedValue([]);

    await controller.list('DISPONIVEL');

    expect(prismaMock.driver.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: 'DISPONIVEL' }
      })
    );
  });

  it('deve criar motorista com status padrao', async () => {
    prismaMock.driver.create.mockResolvedValue({ id: 'driver-1' });

    const result = await controller.create({
      nome: 'Joao',
      cpf: '12345678901',
      cnh: '12345678901',
      cnhVencimentoEm: '2030-12-31',
      categoriaCnh: 'B',
      dataContratacao: '2024-01-01'
    } as any);

    expect(prismaMock.driver.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'DISPONIVEL',
          ativo: true
        })
      })
    );
    expect(result.id).toBe('driver-1');
  });

  it('deve marcar motorista como deletado', async () => {
    prismaMock.driver.update.mockResolvedValue({ id: 'driver-1' });

    await controller.delete('driver-1');

    expect(prismaMock.driver.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'driver-1' },
        data: expect.objectContaining({
          deletedAt: expect.any(Date)
        })
      })
    );
  });
});
