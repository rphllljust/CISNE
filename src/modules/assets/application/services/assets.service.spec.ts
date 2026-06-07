import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { AuditService } from '../../../audit/application/services/audit.service';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';

import { AssetsService } from './assets.service';

describe('AssetsService', () => {
  let service: AssetsService;

  const mockPrisma = {
    asset: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn()
    },
    assetMaintenance: {
      create: jest.fn()
    },
    inventoryTransaction: {
      create: jest.fn()
    },
    $transaction: jest.fn()
  };

  const mockAuditService = {
    register: jest.fn()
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
      providers: [
        AssetsService,
        { provide: AuditService, useValue: mockAuditService },
        { provide: PrismaService, useValue: mockPrisma }
      ]
    }).compile();

    service = module.get(AssetsService);
  });

  it('creates an asset, validates uniqueness and registers audit', async () => {
    mockPrisma.asset.findUnique.mockResolvedValue(null);
    mockPrisma.asset.findFirst.mockResolvedValue(null);
    mockPrisma.asset.create.mockResolvedValue({
      id: 'asset-1',
      code: 'AT-001',
      name: 'Notebook',
      status: 'IN_STOCK'
    });

    const result = await service.create(
      {
        code: 'AT-001',
        name: 'Notebook',
        category: 'TI',
        serialNumber: 'SN-001',
        active: true
      },
      mockActor as never
    );

    expect(result).toEqual(
      expect.objectContaining({
        id: 'asset-1',
        code: 'AT-001',
        name: 'Notebook'
      })
    );
    expect(mockPrisma.asset.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          code: 'AT-001',
          serialNumber: 'SN-001'
        })
      })
    );
    expect(mockAuditService.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'ASSET_CREATED',
        resource: 'asset',
        resourceId: 'asset-1',
        actorId: 'user-123'
      })
    );
  });

  it('rejects duplicate asset code', async () => {
    mockPrisma.asset.findUnique.mockResolvedValue({ id: 'asset-existing' });

    await expect(
      service.create(
        {
          code: 'AT-001',
          name: 'Notebook',
          category: 'TI'
        },
        mockActor as never
      )
    ).rejects.toThrow(ConflictException);
  });

  it('returns paginated assets using the requested filters', async () => {
    mockPrisma.asset.findMany.mockResolvedValue([{ id: 'asset-1' }]);
    mockPrisma.asset.count.mockResolvedValue(1);
    mockPrisma.$transaction.mockResolvedValue([[{ id: 'asset-1' }], 1]);

    const result = await service.findAll({
      page: 1,
      limit: 20,
      search: 'note',
      status: 'IN_STOCK' as never,
      category: 'TI',
      supplierId: undefined,
      active: true,
      sort: 'name:asc'
    } as never);

    expect(result.meta.total).toBe(1);
    expect(result.items).toHaveLength(1);
  });

  it('updates an asset and checks for conflicting code changes', async () => {
    mockPrisma.asset.findFirst
      .mockResolvedValueOnce({ id: 'asset-1', code: 'AT-001', serialNumber: 'SN-001', name: 'Notebook', status: 'IN_STOCK' })
      .mockResolvedValueOnce({ id: 'asset-other' });

    await expect(
      service.update(
        'asset-1',
        {
          code: 'AT-002'
        },
        mockActor as never
      )
    ).rejects.toThrow(ConflictException);
  });

  it('soft deletes an asset and writes audit trail', async () => {
    mockPrisma.asset.findFirst.mockResolvedValue({ id: 'asset-1' });
    mockPrisma.asset.update.mockResolvedValue({ id: 'asset-1' });

    await service.remove('asset-1', mockActor as never);

    expect(mockPrisma.asset.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'asset-1' },
        data: expect.objectContaining({
          active: false,
          deletedAt: expect.any(Date)
        })
      })
    );
    expect(mockAuditService.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'ASSET_SOFT_DELETED',
        resourceId: 'asset-1'
      })
    );
  });

  it('registers maintenance and flips asset status when the maintenance is in progress', async () => {
    mockPrisma.asset.findFirst.mockResolvedValue({ id: 'asset-1' });
    mockPrisma.assetMaintenance.create.mockResolvedValue({
      id: 'maint-1',
      assetId: 'asset-1',
      status: 'IN_PROGRESS',
      type: 'PREVENTIVE'
    });
    mockPrisma.asset.update.mockResolvedValue({ id: 'asset-1' });

    const result = await service.registerMaintenance(
      'asset-1',
      {
        type: 'PREVENTIVE' as never,
        status: 'IN_PROGRESS' as never,
        scheduledAt: '2026-06-07T10:00:00.000Z',
        description: 'Check-up'
      },
      mockActor as never
    );

    expect(result).toEqual(expect.objectContaining({ id: 'maint-1' }));
    expect(mockPrisma.asset.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'asset-1' },
        data: expect.objectContaining({ status: 'MAINTENANCE' })
      })
    );
    expect(mockAuditService.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'ASSET_MAINTENANCE_REGISTERED',
        resourceId: 'asset-1'
      })
    );
  });

  it('registers inventory transaction and updates location/status', async () => {
    mockPrisma.asset.findFirst.mockResolvedValue({
      id: 'asset-1',
      status: 'RETIRED',
      location: 'Warehouse A'
    });
    mockPrisma.inventoryTransaction.create.mockResolvedValue({
      id: 'tx-1',
      type: 'INBOUND'
    });
    mockPrisma.asset.update.mockResolvedValue({ id: 'asset-1' });

    const result = await service.registerInventoryTransaction(
      'asset-1',
      {
        type: 'INBOUND' as never,
        quantity: 1,
        toLocation: 'Warehouse B',
        occurredAt: '2026-06-07T10:00:00.000Z'
      },
      mockActor as never
    );

    expect(result).toEqual(expect.objectContaining({ id: 'tx-1' }));
    expect(mockPrisma.asset.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'asset-1' },
        data: expect.objectContaining({
          location: 'Warehouse B',
          status: 'IN_STOCK'
        })
      })
    );
    expect(mockAuditService.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'ASSET_INVENTORY_TRANSACTION_REGISTERED',
        resourceId: 'asset-1'
      })
    );
  });

  it('throws when the asset to be updated does not exist', async () => {
    mockPrisma.asset.findFirst.mockResolvedValue(null);

    await expect(
      service.update(
        'asset-missing',
        {
          name: 'Updated'
        },
        mockActor as never
      )
    ).rejects.toThrow(NotFoundException);
  });
});
