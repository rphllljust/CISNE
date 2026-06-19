import { Test } from '@nestjs/testing';
import { Priority, ServiceOrderStatus } from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { createPrismaServiceMock } from '../../../../test/service-test-kit';

import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  let service: ReportsService;

  const prismaMock: any = createPrismaServiceMock();

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.serviceOrder = {
      count: jest.fn(),
      findMany: jest.fn(),
      groupBy: jest.fn()
    };
    prismaMock.user = {
      findUnique: jest.fn(),
      findMany: jest.fn()
    };

    prismaMock.serviceOrder.count
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1);
    prismaMock.serviceOrder.findMany.mockResolvedValueOnce([
      {
        openedAt: new Date('2026-06-13T08:00:00Z'),
        startedAt: new Date('2026-06-13T09:00:00Z'),
        completedAt: new Date('2026-06-13T10:30:00Z'),
        serviceType: { estimatedDurationMinutes: 120 }
      }
    ]);
    prismaMock.serviceOrder.groupBy.mockResolvedValue([{ status: 'OPEN', _count: { _all: 10 } }]);

    prismaMock.user.findUnique.mockResolvedValue({
      id: 'tech-1',
      fullName: 'Tecnico 1',
      email: 'tech@example.com'
    });
    prismaMock.user.findMany.mockResolvedValue([]);

    const module = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: PrismaService, useValue: prismaMock }
      ]
    }).compile();

    service = module.get(ReportsService);
  });

  it('deve consolidar o dashboard operacional', async () => {
    const result = (await service.dashboard({
      status: ServiceOrderStatus.OPEN,
      priority: Priority.HIGH
    } as any)) as any;

    expect(result.totals).toEqual(
      expect.objectContaining({
        total: 10,
        completed: 4,
        canceled: 1,
        inProgress: 3
      })
    );
    expect(result.kpis).toEqual(
      expect.objectContaining({
        slaComplianceRate: 50,
        reworkRate: 25,
        averageResponseMinutes: 60,
        durationAccuracyPercent: 75
      })
    );
  });

  it('deve calcular eficiencia do tecnico', async () => {
    prismaMock.serviceOrder.count.mockReset();
    prismaMock.serviceOrder.findMany.mockReset();
    prismaMock.serviceOrder.findMany.mockResolvedValue([
      {
        id: 'so-1',
        status: ServiceOrderStatus.COMPLETED,
        openedAt: new Date('2026-06-13T08:00:00Z'),
        completedAt: new Date('2026-06-13T10:00:00Z'),
        reopenedCount: 1,
        slaBreached: false
      }
    ]);
    prismaMock.serviceOrder.count
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);

    const result = (await service.technicianEfficiency('tech-1', {} as any)) as any;

    expect(result.technician).toEqual(
      expect.objectContaining({
        id: 'tech-1',
        fullName: 'Tecnico 1'
      })
    );
    expect(result.totals).toEqual(
      expect.objectContaining({
        totalOrders: 1,
        completedOrders: 1,
        reworkCount: 1,
        breachedOrders: 0
      })
    );
  });
});
