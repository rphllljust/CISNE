import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { ClientType } from '@prisma/client';

import { REPOSITORY_TOKENS } from '../../../../common/constants/injection-tokens';
import { AuditService } from '../../../audit/application/services/audit.service';

import { ClientsService } from './clients.service';

describe('ClientsService', () => {
  let service: ClientsService;
  let auditService: AuditService;

  const mockClientsRepository = {
    findByTaxId: jest.fn(),
    create: jest.fn(),
    findMany: jest.fn(),
    findSummary: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    softDelete: jest.fn()
  };

  const mockAuditService = {
    register: jest.fn()
  };

  const mockActor = {
    sub: 'user-123',
    email: 'admin@test.com',
    fullName: 'Admin User',
    roles: ['ADMIN'],
    permissions: ['CLIENTS_CREATE', 'CLIENTS_WRITE'],
    status: 'ACTIVE',
    mustChangePassword: false
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        ClientsService,
        {
          provide: REPOSITORY_TOKENS.CLIENTS_REPOSITORY,
          useValue: mockClientsRepository
        },
        {
          provide: AuditService,
          useValue: mockAuditService
        }
      ]
    }).compile();

    service = module.get<ClientsService>(ClientsService);
    auditService = module.get<AuditService>(AuditService);
  });

  describe('create', () => {
    const createDto = {
      type: 'BUSINESS' as ClientType,
      name: 'Test Company',
      taxId: '12345678000190',
      email: 'contact@test.com',
      phone: '1133334444',
      mobile: '11999998888',
      contactName: 'John Doe',
      addresses: [],
      contract: undefined
    };

    it('should successfully create client with valid data', async () => {
      const expectedClient = {
        id: 'client-123',
        type: 'BUSINESS',
        name: 'Test Company',
        taxId: '12345678000190',
        email: 'contact@test.com',
        active: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        addresses: [],
        contracts: []
      };

      mockClientsRepository.findByTaxId.mockResolvedValue(null);
      mockClientsRepository.create.mockResolvedValue(expectedClient);

      const result = await service.create(createDto, mockActor);

      expect(result.id).toBe('client-123');
      expect(result.name).toBe('Test Company');
      expect(mockClientsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'BUSINESS',
          taxId: '12345678000190'
        })
      );
      expect(auditService.register).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'CLIENT_CREATED',
          resource: 'client',
          resourceId: 'client-123',
          actorId: 'user-123'
        })
      );
    });

    it('should throw ConflictException when taxId already exists', async () => {
      mockClientsRepository.findByTaxId.mockResolvedValue({
        id: 'existing-client-id',
        name: 'Existing Company'
      });

      await expect(service.create(createDto, mockActor)).rejects.toThrow(
        ConflictException
      );
      expect(mockClientsRepository.create).not.toHaveBeenCalled();
    });

    it('should create client with optional contract', async () => {
      const dtoWithContract = {
        ...createDto,
        contract: {
          code: 'CT-001',
          title: 'Service Contract',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
          slaId: 'sla-123',
          serviceScope: 'Full support'
        }
      };

      const expectedClient = {
        id: 'client-123',
        ...dtoWithContract
      };

      mockClientsRepository.findByTaxId.mockResolvedValue(null);
      mockClientsRepository.create.mockResolvedValue(expectedClient);

      const result = await service.create(dtoWithContract, mockActor);

      expect(result).toBeDefined();
      expect(mockClientsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          contract: expect.objectContaining({
            code: 'CT-001',
            title: 'Service Contract'
          })
        })
      );
    });

    it('should convert contract dates to Date objects', async () => {
      const dtoWithContract = {
        ...createDto,
        contract: {
          code: 'CT-001',
          title: 'Service Contract',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
          slaId: 'sla-123'
        }
      };

      mockClientsRepository.findByTaxId.mockResolvedValue(null);
      mockClientsRepository.create.mockResolvedValue({ id: 'client-123' });

      await service.create(dtoWithContract, mockActor);

      const createCall = mockClientsRepository.create.mock.calls[0][0];
      expect(createCall.contract.startDate).toBeInstanceOf(Date);
      expect(createCall.contract.endDate).toBeInstanceOf(Date);
    });

    it('should create client without optional contract', async () => {
      mockClientsRepository.findByTaxId.mockResolvedValue(null);
      mockClientsRepository.create.mockResolvedValue({ id: 'client-123' });

      const result = await service.create(
        {
          ...createDto,
          contract: undefined
        } as any,
        mockActor
      );

      expect(result).toBeDefined();
      const createCall = mockClientsRepository.create.mock.calls[0][0];
      expect(createCall.contract).toBeUndefined();
    });

    it('should register audit log with client details', async () => {
      mockClientsRepository.findByTaxId.mockResolvedValue(null);
      mockClientsRepository.create.mockResolvedValue({
        id: 'client-123',
        type: 'BUSINESS',
        name: 'Test Company',
        taxId: '12345678000190'
      });

      await service.create(createDto, mockActor);

      expect(auditService.register).toHaveBeenCalledWith(
        expect.objectContaining({
          after: expect.objectContaining({
            type: 'BUSINESS',
            name: 'Test Company',
            taxId: '12345678000190'
          })
        })
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated list of clients', async () => {
      const mockClients = [
        { id: 'client-1', name: 'Company 1' },
        { id: 'client-2', name: 'Company 2' }
      ];

      const mockSummary = {
        total: 100,
        active: 90,
        inactive: 10,
        pending: 5
      };

      mockClientsRepository.findMany.mockResolvedValue({
        items: mockClients,
        total: 100
      });
      mockClientsRepository.findSummary.mockResolvedValue(mockSummary);

      const result = await service.findAll({
        page: 1,
        limit: 10,
        search: undefined,
        sort: 'name',
        type: undefined,
        active: undefined,
        taxId: undefined,
        contactName: undefined,
        email: undefined,
        city: undefined,
        state: undefined,
        contractActive: undefined
      });

      expect(result.items).toHaveLength(2);
      expect(result.meta.page).toBe(1);
      expect(result.meta.limit).toBe(10);
      expect(result.meta.total).toBe(100);
      expect(result.meta.summary.total).toBe(100);
    });

    it('should apply search filter to findMany', async () => {
      mockClientsRepository.findMany.mockResolvedValue({
        items: [],
        total: 0
      });
      mockClientsRepository.findSummary.mockResolvedValue({
        total: 0,
        active: 0,
        inactive: 0,
        pending: 0
      });

      await service.findAll({
        page: 1,
        limit: 10,
        search: 'Test Company',
        sort: 'name'
      } as any);

      expect(mockClientsRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'Test Company'
        })
      );
    });

    it('should calculate total pages correctly', async () => {
      mockClientsRepository.findMany.mockResolvedValue({
        items: [],
        total: 45
      });
      mockClientsRepository.findSummary.mockResolvedValue({
        total: 45,
        active: 40,
        inactive: 5,
        pending: 0
      });

      const result = await service.findAll({
        page: 2,
        limit: 10,
        search: undefined,
        sort: 'name'
      } as any);

      expect(result.meta.totalPages).toBe(5);
    });
  });

  describe('findById', () => {
    it('should return client when found', async () => {
      const mockClient = {
        id: 'client-123',
        name: 'Test Company',
        taxId: '12345678000190',
        active: true
      };

      mockClientsRepository.findById.mockResolvedValue(mockClient);

      const result = await service.findById('client-123');

      expect(result.id).toBe('client-123');
      expect(result.name).toBe('Test Company');
    });

    it('should throw NotFoundException when client not found', async () => {
      mockClientsRepository.findById.mockResolvedValue(null);

      await expect(service.findById('nonexistent-id')).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('update', () => {
    const updateDto = {
      name: 'Updated Company',
      email: 'newemail@test.com',
      phone: '1144445555'
    };

    it('should successfully update client with valid data', async () => {
      const existingClient = {
        id: 'client-123',
        name: 'Test Company',
        taxId: '12345678000190',
        active: true
      };

      const updatedClient = {
        id: 'client-123',
        name: 'Updated Company',
        email: 'newemail@test.com',
        phone: '1144445555',
        updatedAt: new Date()
      };

      mockClientsRepository.findById.mockResolvedValue(existingClient);
      mockClientsRepository.findByTaxId.mockResolvedValue(null);
      mockClientsRepository.update.mockResolvedValue(updatedClient);

      const result = await service.update('client-123', updateDto, mockActor);

      expect(result.name).toBe('Updated Company');
      expect(mockClientsRepository.update).toHaveBeenCalledWith(
        'client-123',
        expect.objectContaining(updateDto)
      );
      expect(auditService.register).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'CLIENT_UPDATED',
          resource: 'client',
          resourceId: 'client-123'
        })
      );
    });

    it('should throw NotFoundException when updating nonexistent client', async () => {
      mockClientsRepository.findById.mockResolvedValue(null);

      await expect(
        service.update('nonexistent-id', updateDto, mockActor)
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should soft delete client', async () => {
      mockClientsRepository.findById.mockResolvedValue({
        id: 'client-123',
        name: 'Test Company',
        active: true
      });
      mockClientsRepository.softDelete.mockResolvedValue(undefined);

      await service.remove('client-123', mockActor);

      expect(mockClientsRepository.findById).toHaveBeenCalledWith('client-123');
      expect(mockClientsRepository.softDelete).toHaveBeenCalledWith('client-123');
      expect(auditService.register).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'CLIENT_SOFT_DELETED',
          resource: 'client',
          resourceId: 'client-123'
        })
      );
    });

    it('should throw NotFoundException when removing nonexistent client', async () => {
      mockClientsRepository.findById.mockResolvedValue(null);

      await expect(service.remove('nonexistent-id', mockActor)).rejects.toThrow(
        NotFoundException
      );
    });
  });
});
