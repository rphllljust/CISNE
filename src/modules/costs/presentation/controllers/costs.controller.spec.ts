import { Test } from '@nestjs/testing';

import { createGuardedControllerTestProviders } from '../../../../test/guarded-controller-test-providers';
import { CostsService } from '../../application/services/costs.service';

import { CostsController } from './costs.controller';

describe('CostsController', () => {
  let controller: CostsController;

  const serviceMock = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    getTotalByServiceOrder: jest.fn(),
    getTotalByContract: jest.fn(),
    getTotalByVehicle: jest.fn(),
    getTotalByDriver: jest.fn()
  };
  const { providers } = createGuardedControllerTestProviders();

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      controllers: [CostsController],
      providers: [{ provide: CostsService, useValue: serviceMock }, ...providers]
    }).compile();

    controller = module.get(CostsController);
  });

  it('deve delegar criacao de custo', async () => {
    serviceMock.create.mockResolvedValue({ id: 'cost-1' });

    const result = await controller.create({
      tipo: 'MANUTENCAO',
      descricao: 'Troca de oleo',
      valor: 100
    } as any);

    expect(serviceMock.create).toHaveBeenCalledWith(
      expect.objectContaining({ descricao: 'Troca de oleo' })
    );
    expect(result.id).toBe('cost-1');
  });

  it('deve delegar relatorio por veiculo', async () => {
    serviceMock.getTotalByVehicle.mockResolvedValue(123);

    const result = await controller.getTotalByVehicle('vehicle-1');

    expect(serviceMock.getTotalByVehicle).toHaveBeenCalledWith('vehicle-1');
    expect(result).toEqual({ vehicleId: 'vehicle-1', total: 123 });
  });
});
