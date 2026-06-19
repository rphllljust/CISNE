import { Test } from '@nestjs/testing';

import { createGuardedControllerTestProviders } from '../../../../test/guarded-controller-test-providers';
import { GlossService } from '../../application/services/gloss.service';

import { GlossController } from './gloss.controller';

describe('GlossController', () => {
  let controller: GlossController;

  const serviceMock = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    approve: jest.fn()
  };
  const { providers } = createGuardedControllerTestProviders();

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      controllers: [GlossController],
      providers: [{ provide: GlossService, useValue: serviceMock }, ...providers]
    }).compile();

    controller = module.get(GlossController);
  });

  it('deve delegar criacao de glosa', async () => {
    serviceMock.create.mockResolvedValue({ id: 'gloss-1' });

    const result = await controller.create({
      valorCobrado: 500,
      valorAprovado: 450,
      motivo: 'Glosa'
    } as any);

    expect(serviceMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        motivo: 'Glosa'
      })
    );
    expect(result.id).toBe('gloss-1');
  });

  it('deve aprovar glosa via service', async () => {
    serviceMock.approve.mockResolvedValue({ status: 'APROVADA' });

    const result = await controller.approve('gloss-1');

    expect(serviceMock.approve).toHaveBeenCalledWith('gloss-1');
    expect(result.status).toBe('APROVADA');
  });
});
