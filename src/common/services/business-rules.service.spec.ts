import { BadRequestException } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../../infrastructure/prisma/prisma.service';

import { BusinessRulesService } from './business-rules.service';

describe('BusinessRulesService', () => {
  let service: BusinessRulesService;
  let prisma: PrismaService;

  const mockPrismaService = {
    contract: {
      findUnique: jest.fn(),
    },
    contractService: {
      findFirst: jest.fn(),
    },
    vehicle: {
      findUnique: jest.fn(),
    },
    driver: {
      findUnique: jest.fn(),
    },
    schedule: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
    serviceOrder: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessRulesService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<BusinessRulesService>(BusinessRulesService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validateContractActive', () => {
    it('should pass when contract is ACTIVE', async () => {
      mockPrismaService.contract.findUnique.mockResolvedValue({
        status: 'ACTIVE',
        title: 'Test Contract',
      });

      await expect(
        service.validateContractActive('contract-id')
      ).resolves.not.toThrow();
    });

    it('should throw when contract not found', async () => {
      mockPrismaService.contract.findUnique.mockResolvedValue(null);

      await expect(service.validateContractActive('contract-id')).rejects.toThrow(
        BadRequestException
      );
    });

    it('should throw when contract is not ACTIVE', async () => {
      mockPrismaService.contract.findUnique.mockResolvedValue({
        status: 'DRAFT',
        title: 'Test Contract',
      });

      await expect(service.validateContractActive('contract-id')).rejects.toThrow(
        /não está ativo/
      );
    });
  });

  describe('validateContractHasServices', () => {
    it('should pass when contract has services', async () => {
      mockPrismaService.contractService.findFirst.mockResolvedValue({
        id: 'service-id',
      });

      await expect(
        service.validateContractHasServices('contract-id')
      ).resolves.not.toThrow();
    });

    it('should throw when contract has no services', async () => {
      mockPrismaService.contractService.findFirst.mockResolvedValue(null);

      await expect(
        service.validateContractHasServices('contract-id')
      ).rejects.toThrow(/não possui serviços contratados/);
    });
  });

  describe('validateVehicleAvailable', () => {
    it('should pass when vehicle is DISPONIVEL', async () => {
      mockPrismaService.vehicle.findUnique.mockResolvedValue({
        status: 'DISPONIVEL',
        placa: 'ABC-1234',
      });

      await expect(
        service.validateVehicleAvailable('vehicle-id')
      ).resolves.not.toThrow();
    });

    it('should throw when vehicle is in MAINTENANCE', async () => {
      mockPrismaService.vehicle.findUnique.mockResolvedValue({
        status: 'EM_MANUTENCAO',
        placa: 'ABC-1234',
      });

      await expect(service.validateVehicleAvailable('vehicle-id')).rejects.toThrow(
        /em MANUTENÇÃO/
      );
    });

    it('should throw when vehicle is BLOCKED', async () => {
      mockPrismaService.vehicle.findUnique.mockResolvedValue({
        status: 'BLOQUEADO',
        placa: 'ABC-1234',
      });

      await expect(service.validateVehicleAvailable('vehicle-id')).rejects.toThrow(
        /BLOQUEADO/
      );
    });

    it('should throw when vehicle is not found', async () => {
      mockPrismaService.vehicle.findUnique.mockResolvedValue(null);

      await expect(service.validateVehicleAvailable('vehicle-id')).rejects.toThrow(
        /não encontrado/
      );
    });
  });

  describe('validateDriverAvailable', () => {
    it('should pass when driver is available with valid CNH', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      mockPrismaService.driver.findUnique.mockResolvedValue({
        status: 'DISPONIVEL',
        cnhVencimentoEm: futureDate,
        nome: 'John Doe',
        cnh: '1234567890',
      });

      await expect(
        service.validateDriverAvailable('driver-id')
      ).resolves.not.toThrow();
    });

    it('should throw when driver is BLOCKED', async () => {
      mockPrismaService.driver.findUnique.mockResolvedValue({
        status: 'BLOQUEADO',
        nome: 'John Doe',
        cnhVencimentoEm: new Date(),
        cnh: '1234567890',
      });

      await expect(service.validateDriverAvailable('driver-id')).rejects.toThrow(
        /BLOQUEADO/
      );
    });

    it('should throw when driver CNH is expired', async () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 10);

      mockPrismaService.driver.findUnique.mockResolvedValue({
        status: 'DISPONIVEL',
        cnhVencimentoEm: pastDate,
        nome: 'John Doe',
        cnh: '1234567890',
      });

      await expect(service.validateDriverAvailable('driver-id')).rejects.toThrow(
        /vencida/
      );
    });

    it('should throw when driver not found', async () => {
      mockPrismaService.driver.findUnique.mockResolvedValue(null);

      await expect(service.validateDriverAvailable('driver-id')).rejects.toThrow(
        /não encontrado/
      );
    });
  });

  describe('validateServiceOrderCanBeInvoiced', () => {
    it('should pass when SO is COMPLETED', async () => {
      mockPrismaService.serviceOrder.findUnique.mockResolvedValue({
        status: 'COMPLETED',
        orderNumber: 1,
      });

      await expect(
        service.validateServiceOrderCanBeInvoiced('so-id')
      ).resolves.not.toThrow();
    });

    it('should throw when SO is not invoiceable status', async () => {
      mockPrismaService.serviceOrder.findUnique.mockResolvedValue({
        status: 'OPEN',
        orderNumber: 1,
      });

      await expect(
        service.validateServiceOrderCanBeInvoiced('so-id')
      ).rejects.toThrow(/não pode ser faturada/);
    });
  });

  describe('validateMeasurementApprovedValue', () => {
    it('should pass when approved value equals total', async () => {
      await expect(
        service.validateMeasurementApprovedValue(1000, 1000)
      ).resolves.not.toThrow();
    });

    it('should pass when approved value is less than total', async () => {
      await expect(
        service.validateMeasurementApprovedValue(1000, 800)
      ).resolves.not.toThrow();
    });

    it('should throw when approved value exceeds total', async () => {
      await expect(
        service.validateMeasurementApprovedValue(1000, 1200)
      ).rejects.toThrow(/não pode ser maior/);
    });

    it('should throw when approved value is zero', async () => {
      await expect(
        service.validateMeasurementApprovedValue(1000, 0)
      ).rejects.toThrow(/deve ser maior que zero/);
    });
  });

  describe('validateCostValue', () => {
    it('should pass when value is positive', async () => {
      await expect(service.validateCostValue(100)).resolves.not.toThrow();
    });

    it('should throw when value is zero', async () => {
      await expect(service.validateCostValue(0)).rejects.toThrow(
        /deve ser maior que zero/
      );
    });

    it('should throw when value is negative', async () => {
      await expect(service.validateCostValue(-50)).rejects.toThrow(
        /deve ser maior que zero/
      );
    });

    it('should throw when value is not finite', async () => {
      await expect(service.validateCostValue(Infinity)).rejects.toThrow(
        /inválido/
      );
    });
  });
});
