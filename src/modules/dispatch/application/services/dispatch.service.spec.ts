import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import {
  createAuditServiceMock,
  createPrismaServiceMock,
  createTestActor
} from '../../../../test/service-test-kit';
import { AuditService } from '../../../audit/application/services/audit.service';

import { DispatchService } from './dispatch.service';

describe('DispatchService', () => {
  let service: DispatchService;

  const prismaMock: any = createPrismaServiceMock();
  const auditServiceMock = createAuditServiceMock();

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.user = {
      findFirst: jest.fn()
    };
    prismaMock.technicianLocationPing = {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn()
    };
    prismaMock.serviceOrder = {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      groupBy: jest.fn()
    };
    prismaMock.serviceOrderGeoLocation = {
      findUnique: jest.fn()
    };
    prismaMock.address = {
      findUnique: jest.fn()
    };

    prismaMock.user.findFirst.mockResolvedValue({
      id: 'tech-1',
      fullName: 'Tecnico 1'
    });
    prismaMock.technicianLocationPing.create.mockResolvedValue({
      id: 'ping-1',
      latitude: -8.76,
      longitude: -63.9
    });

    const module = await Test.createTestingModule({
      providers: [
        DispatchService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditService, useValue: auditServiceMock }
      ]
    }).compile();

    service = module.get(DispatchService);
  });

  it('deve registrar localização do técnico e auditar a atualização', async () => {
    const result = await service.updateTechnicianLocation(
      'tech-1',
      {
        latitude: -8.76,
        longitude: -63.9,
        accuracyM: 12.5,
        source: 'mobile'
      } as any,
      createTestActor({ sub: 'actor-1' })
    );

    expect(result).toEqual(
      expect.objectContaining({
        technicianId: 'tech-1',
        technicianName: 'Tecnico 1',
        ping: expect.objectContaining({ id: 'ping-1' })
      })
    );
    expect(prismaMock.technicianLocationPing.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'tech-1',
          source: 'mobile'
        })
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: 'actor-1',
        action: 'TECHNICIAN_LOCATION_UPDATED',
        resourceId: 'tech-1'
      })
    );
  });

  it('deve rejeitar técnico inexistente', async () => {
    prismaMock.user.findFirst.mockResolvedValueOnce(null);

    await expect(
      service.updateTechnicianLocation(
        'missing',
        {
          latitude: -8.76,
          longitude: -63.9
        } as any,
        createTestActor()
      )
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deve otimizar rota a partir de coordenada inicial explícita', async () => {
    prismaMock.serviceOrder.findMany.mockResolvedValue([
      {
        id: 'so-1',
        orderNumber: 101,
        title: 'Ordem 1',
        locationAddressId: 'addr-1'
      },
      {
        id: 'so-2',
        orderNumber: 102,
        title: 'Ordem 2',
        locationAddressId: 'addr-2'
      }
    ]);
    prismaMock.serviceOrderGeoLocation.findUnique.mockImplementation(async ({ where }: any) => {
      if (where.serviceOrderId === 'so-1') {
        return { latitude: 0, longitude: 1 };
      }
      if (where.serviceOrderId === 'so-2') {
        return { latitude: 0, longitude: 2 };
      }
      return null;
    });

    const result = await service.optimizeRoute({
      serviceOrderIds: ['so-1', 'so-2'],
      startLatitude: 0,
      startLongitude: 0
    } as any);

    expect(result.startPoint).toEqual({ latitude: 0, longitude: 0 });
    expect(result.route).toHaveLength(2);
    expect(result.route[0]).toEqual(
      expect.objectContaining({
        serviceOrderId: 'so-1',
        sequence: 1
      })
    );
    expect(result.route[1]).toEqual(
      expect.objectContaining({
        serviceOrderId: 'so-2',
        sequence: 2
      })
    );
  });
});
