import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { createPrismaServiceMock } from '../../../../test/service-test-kit';

import { AutomationMetricsService } from './automation-metrics.service';

describe('AutomationMetricsService', () => {
  let service: AutomationMetricsService;

  const prismaMock: any = createPrismaServiceMock();

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-06-13T12:00:00Z'));

    prismaMock.serviceOrder = {
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn()
    };
    prismaMock.documentExtraction = {
      count: jest.fn(),
      groupBy: jest.fn(),
      findMany: jest.fn()
    };
    prismaMock.schedule = {
      count: jest.fn()
    };
    prismaMock.$queryRaw = jest.fn();

    prismaMock.serviceOrder.count
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(0);
    prismaMock.documentExtraction.count
      .mockResolvedValueOnce(7)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0)
      .mockResolvedValueOnce(5);
    prismaMock.schedule.count.mockResolvedValueOnce(8).mockResolvedValueOnce(8);
    prismaMock.documentExtraction.groupBy.mockResolvedValue([
      {
        sourceType: 'PDF',
        _count: { _all: 4 },
        _avg: { overallConfidence: 0.91 }
      }
    ]);
    prismaMock.documentExtraction.findMany.mockResolvedValue([
      {
        createdAt: new Date('2026-06-13T08:00:00Z'),
        serviceOrderId: 'so-1'
      }
    ]);
    prismaMock.serviceOrder.findUnique.mockResolvedValue({
      openedAt: new Date('2026-06-13T10:00:00Z')
    });
    prismaMock.$queryRaw.mockResolvedValue([]);

    const module = await Test.createTestingModule({
      providers: [{ provide: PrismaService, useValue: prismaMock }, AutomationMetricsService]
    }).compile();

    service = module.get(AutomationMetricsService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deve consolidar o dashboard de automação', async () => {
    const result = await service.getAutomationDashboard();

    expect(result).toEqual(
      expect.objectContaining({
        automationRate: 40,
        extractionErrorRate: 28.57,
        clientConfirmationRate: 100,
        avgProcessingMinutes: 120,
        totalExtractions: 7,
        totalAutoCreated: 4,
        totalManualCorrections: 2,
        lowConfidenceExtractions: 1,
        anomalies: [],
        bySourceType: [{ sourceType: 'PDF', count: 4, avgConfidence: 0.91 }]
      })
    );
  });

  it('deve gerar série temporal de taxa de automação', async () => {
    prismaMock.serviceOrder.count.mockReset();
    prismaMock.serviceOrder.count.mockImplementation(({ where }: any) => {
      if (where.autoCreated) {
        return Promise.resolve(2);
      }
      return Promise.resolve(5);
    });

    const result = await service.getAutomationRateTimeSeries(3);

    expect(result).toHaveLength(3);
    expect(result[0]).toEqual(
      expect.objectContaining({
        date: '2026-06-11',
        total: 5,
        autoCreated: 2,
        rate: 40
      })
    );
    expect(result[2]).toEqual(
      expect.objectContaining({
        date: '2026-06-13',
        total: 5,
        autoCreated: 2,
        rate: 40
      })
    );
  });
});
