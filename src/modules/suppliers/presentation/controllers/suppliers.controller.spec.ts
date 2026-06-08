import { Test } from '@nestjs/testing';

import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import { SuppliersService } from '../../application/services/suppliers.service';

import { SuppliersController } from './suppliers.controller';

describe('SuppliersController', () => {
  let controller: SuppliersController;

  const serviceMock = {
    create: jest.fn(),
    findAll: jest.fn(),
    listExpiringContracts: jest.fn(),
    findById: jest.fn(),
    listSupplierContacts: jest.fn(),
    listSupplierBankAccounts: jest.fn(),
    listSupplierDocuments: jest.fn(),
    listSupplierOperationalLinks: jest.fn(),
    listSupplierHistory: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    addContract: jest.fn(),
    addContact: jest.fn(),
    updateContact: jest.fn(),
    removeContact: jest.fn(),
    addBankAccount: jest.fn(),
    updateBankAccount: jest.fn(),
    removeBankAccount: jest.fn(),
    addDocument: jest.fn(),
    updateDocument: jest.fn(),
    addOperationalLink: jest.fn(),
    updateOperationalLink: jest.fn(),
    removeOperationalLink: jest.fn(),
    createHistory: jest.fn()
  };

  const actor: JwtUserPayload = {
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
      controllers: [SuppliersController],
      providers: [{ provide: SuppliersService, useValue: serviceMock }]
    }).compile();

    controller = module.get(SuppliersController);
  });

  it('delegates history creation with the authenticated actor', async () => {
    serviceMock.createHistory.mockResolvedValue({ id: 'history-1' });

    await controller.createHistory(
      'supplier-1',
      {
        actionType: 'UPDATED',
        title: 'Manual entry',
        actorId: 'spoofed-user'
      } as any,
      actor
    );

    expect(serviceMock.createHistory).toHaveBeenCalledWith(
      'supplier-1',
      expect.objectContaining({
        actionType: 'UPDATED',
        title: 'Manual entry'
      }),
      actor
    );
  });

  it('lists supplier history via service', async () => {
    serviceMock.listSupplierHistory.mockResolvedValue([{ id: 'history-1' }]);

    const result = await controller.listHistory('supplier-1');

    expect(result).toEqual([{ id: 'history-1' }]);
    expect(serviceMock.listSupplierHistory).toHaveBeenCalledWith('supplier-1');
  });
});
