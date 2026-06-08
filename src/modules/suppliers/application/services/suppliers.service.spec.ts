import { ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { SupplierStatus, SupplierHistoryActionType } from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../audit/application/services/audit.service';

import { SuppliersService } from './suppliers.service';

describe('SuppliersService', () => {
  let service: SuppliersService;

  const mockPrisma = {
    supplier: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      findMany: jest.fn()
    },
    supplierHistory: {
      create: jest.fn(),
      findMany: jest.fn()
    },
    supplierContract: {
      create: jest.fn(),
      findMany: jest.fn()
    },
    supplierContact: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn()
    },
    supplierBankAccount: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn()
    },
    supplierDocument: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    },
    supplierOperationalLink: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    },
    $transaction: jest.fn(async (operations: any) => {
      if (Array.isArray(operations)) {
        return Promise.all(operations.map((operation) => operation));
      }
      return operations(mockPrisma);
    })
  } as any;

  const mockAudit = {
    register: jest.fn()
  };

  const actor = {
    sub: 'user-123',
    email: 'admin@test.com',
    fullName: 'Admin User',
    status: 'ACTIVE',
    mustChangePassword: false,
    roles: ['SUPER_ADMIN'],
    permissions: ['SUPPLIERS_WRITE']
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        SuppliersService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AuditService, useValue: mockAudit }
      ]
    }).compile();

    service = module.get(SuppliersService);
  });

  it('creates supplier with status and audit trail', async () => {
    mockPrisma.supplier.findUnique.mockResolvedValue(null);
    mockPrisma.supplier.create.mockResolvedValue({
      id: 'supplier-1',
      name: 'Fornecedor Teste',
      legalName: null,
      taxId: '12345678000190',
      status: SupplierStatus.ACTIVE,
      email: null,
      phone: null,
      contactName: null,
      notes: null,
      active: true,
      deletedAt: null
    });
    mockPrisma.supplier.findFirst.mockResolvedValue({
      id: 'supplier-1',
      name: 'Fornecedor Teste',
      legalName: null,
      taxId: '12345678000190',
      status: SupplierStatus.ACTIVE,
      email: null,
      phone: null,
      contactName: null,
      notes: null,
      active: true,
      deletedAt: null
    });
    mockPrisma.supplierHistory.create.mockResolvedValue({ id: 'history-1' });

    const result = await service.create(
      {
        name: 'Fornecedor Teste',
        taxId: '12345678000190',
        status: SupplierStatus.HOMOLOGATED
      },
      actor
    );

    expect(mockPrisma.supplier.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: SupplierStatus.HOMOLOGATED,
          active: true
        })
      })
    );
    expect(mockPrisma.supplierHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actionType: SupplierHistoryActionType.CREATED,
          actorId: actor.sub
        })
      })
    );
    expect(mockAudit.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'SUPPLIER_CREATED',
        resource: 'supplier',
        resourceId: 'supplier-1',
        actorId: actor.sub
      })
    );
    expect(result).toBeDefined();
  });

  it('blocks deletion for non-admins when there are dependencies', async () => {
    mockPrisma.supplier.findFirst.mockResolvedValue({
      id: 'supplier-1',
      contracts: [{ id: 'contract-1' }],
      assets: [],
      contacts: [],
      bankAccounts: [],
      documents: [],
      operationalLinks: [],
      history: [{ id: 'history-1' }]
    });

    await expect(
      service.remove('supplier-1', {
        ...actor,
        roles: ['OPERATIONS_MANAGER']
      })
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('records history using authenticated actor', async () => {
    mockPrisma.supplier.findFirst.mockResolvedValue({
      id: 'supplier-1'
    });
    mockPrisma.supplierHistory.create.mockResolvedValue({ id: 'history-1' });

    await service.createHistory(
      'supplier-1',
      {
        actionType: SupplierHistoryActionType.UPDATED,
        title: 'Alteracao manual',
        actorId: 'fake-user'
      },
      actor
    );

    expect(mockPrisma.supplierHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          supplierId: 'supplier-1',
          actorId: actor.sub
        })
      })
    );
  });
});
