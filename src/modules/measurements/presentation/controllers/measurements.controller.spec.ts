import { Test } from '@nestjs/testing';

import { createGuardedControllerTestProviders } from '../../../../test/guarded-controller-test-providers';
import { MeasurementsService } from '../../application/services/measurements.service';

import { MeasurementsController } from './measurements.controller';

describe('MeasurementsController', () => {
  let controller: MeasurementsController;

  const serviceMock = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    send: jest.fn(),
    approve: jest.fn(),
    approvePartial: jest.fn(),
    reject: jest.fn(),
    invoice: jest.fn()
  };
  const { providers } = createGuardedControllerTestProviders();

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      controllers: [MeasurementsController],
      providers: [{ provide: MeasurementsService, useValue: serviceMock }, ...providers]
    }).compile();

    controller = module.get(MeasurementsController);
  });

  it('deve delegar criacao de mediacao com o usuario autenticado', async () => {
    serviceMock.create.mockResolvedValue({ id: 'measurement-1' });

    const result = await controller.create(
      'contract-1',
      {
        dataInicio: '2024-02-01',
        dataFim: '2024-02-28'
      } as any,
      { sub: 'user-1' } as any
    );

    expect(serviceMock.create).toHaveBeenCalledWith(
      'contract-1',
      expect.any(Object),
      'user-1'
    );
    expect(result.id).toBe('measurement-1');
  });

  it('deve delegar aprovacao parcial', async () => {
    serviceMock.approvePartial.mockResolvedValue({ status: 'APROVADA_PARCIALMENTE' });

    const result = await controller.approvePartial(
      'measurement-1',
      { valorAprovado: 900, motivoRejeicao: 'Glosa' } as any,
      { sub: 'user-1' } as any
    );

    expect(serviceMock.approvePartial).toHaveBeenCalledWith(
      'measurement-1',
      expect.objectContaining({ motivoRejeicao: 'Glosa' }),
      'user-1'
    );
    expect(result.status).toBe('APROVADA_PARCIALMENTE');
  });
});
