import { Test } from '@nestjs/testing';

import { AssetsService } from '../../application/services/assets.service';

import { AssetsController } from './assets.controller';

describe('AssetsController', () => {
  let controller: AssetsController;

  const mockAssetsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    registerMaintenance: jest.fn(),
    registerInventoryTransaction: jest.fn()
  };

  const mockActor = {
    sub: 'user-123',
    email: 'admin@test.com',
    fullName: 'Admin User',
    status: 'ACTIVE',
    mustChangePassword: false,
    roles: ['SUPER_ADMIN'],
    permissions: ['assets:create']
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      controllers: [AssetsController],
      providers: [{ provide: AssetsService, useValue: mockAssetsService }]
    }).compile();

    controller = module.get(AssetsController);
  });

  it('delegates create to the service', async () => {
    mockAssetsService.create.mockResolvedValue({ id: 'asset-1' });

    const result = await controller.create(
      { code: 'AT-001', name: 'Notebook' } as never,
      mockActor as never
    );

    expect(result).toEqual({ id: 'asset-1' });
    expect(mockAssetsService.create).toHaveBeenCalledWith(
      { code: 'AT-001', name: 'Notebook' },
      mockActor
    );
  });

  it('delegates findAll to the service', async () => {
    mockAssetsService.findAll.mockResolvedValue({ items: [], meta: { page: 1 } });

    const result = await controller.findAll({ page: 1 } as never);

    expect(result).toEqual({ items: [], meta: { page: 1 } });
    expect(mockAssetsService.findAll).toHaveBeenCalledWith({ page: 1 });
  });

  it('delegates findById to the service', async () => {
    mockAssetsService.findById.mockResolvedValue({ id: 'asset-1' });

    const result = await controller.findById('asset-1');

    expect(result).toEqual({ id: 'asset-1' });
    expect(mockAssetsService.findById).toHaveBeenCalledWith('asset-1');
  });

  it('delegates update to the service', async () => {
    mockAssetsService.update.mockResolvedValue({ id: 'asset-1', name: 'Updated' });

    const result = await controller.update(
      'asset-1',
      { name: 'Updated' } as never,
      mockActor as never
    );

    expect(result).toEqual({ id: 'asset-1', name: 'Updated' });
    expect(mockAssetsService.update).toHaveBeenCalledWith(
      'asset-1',
      { name: 'Updated' },
      mockActor
    );
  });

  it('delegates remove to the service and returns confirmation message', async () => {
    mockAssetsService.remove.mockResolvedValue(undefined);

    const result = await controller.remove('asset-1', mockActor as never);

    expect(result).toEqual({ message: 'Ativo removido com sucesso' });
    expect(mockAssetsService.remove).toHaveBeenCalledWith('asset-1', mockActor);
  });

  it('delegates registerMaintenance to the service', async () => {
    mockAssetsService.registerMaintenance.mockResolvedValue({ id: 'maint-1' });

    const result = await controller.registerMaintenance(
      'asset-1',
      { type: 'PREVENTIVE' } as never,
      mockActor as never
    );

    expect(result).toEqual({ id: 'maint-1' });
    expect(mockAssetsService.registerMaintenance).toHaveBeenCalledWith(
      'asset-1',
      { type: 'PREVENTIVE' },
      mockActor
    );
  });

  it('delegates registerInventoryTransaction to the service', async () => {
    mockAssetsService.registerInventoryTransaction.mockResolvedValue({ id: 'tx-1' });

    const result = await controller.registerInventoryTransaction(
      'asset-1',
      { type: 'INBOUND' } as never,
      mockActor as never
    );

    expect(result).toEqual({ id: 'tx-1' });
    expect(mockAssetsService.registerInventoryTransaction).toHaveBeenCalledWith(
      'asset-1',
      { type: 'INBOUND' },
      mockActor
    );
  });
});
