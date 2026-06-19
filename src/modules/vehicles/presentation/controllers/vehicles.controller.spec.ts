import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { createGuardedControllerTestProviders } from '../../../../test/guarded-controller-test-providers';

import { VehiclesController } from './vehicles.controller';

describe('VehiclesController', () => {
  let controller: VehiclesController;

  const prismaMock = {
    vehicle: {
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
      controllers: [VehiclesController],
      providers: [{ provide: PrismaService, useValue: prismaMock }, ...providers]
    }).compile();

    controller = module.get(VehiclesController);
  });

  it('deve listar veiculos filtrando por status', async () => {
    prismaMock.vehicle.findMany.mockResolvedValue([]);

    await controller.list('DISPONIVEL');

    expect(prismaMock.vehicle.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: 'DISPONIVEL' }
      })
    );
  });

  it('deve criar veiculo com status padrao', async () => {
    prismaMock.vehicle.create.mockResolvedValue({ id: 'vehicle-1' });

    const result = await controller.create({
      placa: 'ABC1D23'
    } as any);

    expect(prismaMock.vehicle.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          placa: 'ABC1D23',
          status: 'DISPONIVEL',
          ativo: true
        })
      })
    );
    expect(result.id).toBe('vehicle-1');
  });

  it('deve marcar veiculo como deletado', async () => {
    prismaMock.vehicle.update.mockResolvedValue({ id: 'vehicle-1' });

    await controller.delete('vehicle-1');

    expect(prismaMock.vehicle.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'vehicle-1' },
        data: expect.objectContaining({
          deletedAt: expect.any(Date)
        })
      })
    );
  });
});
