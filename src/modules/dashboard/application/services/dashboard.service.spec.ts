import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';

import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  let service: DashboardService;

  const prismaMock: any = {
    serviceOrder: {
      count: jest.fn(),
      findMany: jest.fn(),
      groupBy: jest.fn()
    },
    invoice: {
      aggregate: jest.fn(),
      count: jest.fn(),
      findMany: jest.fn(),
      groupBy: jest.fn()
    },
    cost: {
      aggregate: jest.fn(),
      findMany: jest.fn()
    },
    vehicle: {
      groupBy: jest.fn(),
      findMany: jest.fn()
    },
    contract: {
      groupBy: jest.fn(),
      count: jest.fn(),
      findMany: jest.fn()
    },
    nfse: {
      groupBy: jest.fn()
    },
    user: {
      findMany: jest.fn()
    },
    client: {
      findMany: jest.fn()
    }
  };

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-06-13T12:00:00Z'));
    jest.clearAllMocks();

    prismaMock.serviceOrder.count.mockResolvedValue(0);
    prismaMock.serviceOrder.findMany.mockResolvedValue([]);
    prismaMock.serviceOrder.groupBy.mockResolvedValue([]);
    prismaMock.invoice.aggregate.mockResolvedValue({ _sum: { netAmount: 0 } });
    prismaMock.invoice.count.mockResolvedValue(0);
    prismaMock.invoice.findMany.mockResolvedValue([]);
    prismaMock.invoice.groupBy.mockResolvedValue([]);
    prismaMock.cost.aggregate.mockResolvedValue({ _sum: { valor: 0 } });
    prismaMock.cost.findMany.mockResolvedValue([]);
    prismaMock.vehicle.groupBy.mockResolvedValue([]);
    prismaMock.vehicle.findMany.mockResolvedValue([]);
    prismaMock.contract.groupBy.mockResolvedValue([]);
    prismaMock.contract.count.mockResolvedValue(0);
    prismaMock.contract.findMany.mockResolvedValue([]);
    prismaMock.nfse.groupBy.mockResolvedValue([]);
    prismaMock.user.findMany.mockResolvedValue([]);
    prismaMock.client.findMany.mockResolvedValue([]);

    const module = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: PrismaService,
          useValue: prismaMock
        }
      ]
    }).compile();

    service = module.get(DashboardService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deve consolidar indicadores operacionais no overview', async () => {
    const openedAt = new Date('2026-06-13T08:00:00Z');
    prismaMock.serviceOrder.count
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(6);
    prismaMock.serviceOrder.findMany.mockResolvedValueOnce([
      {
        id: 'so-1',
        openedAt,
        startedAt: new Date('2026-06-13T08:30:00Z'),
        completedAt: new Date('2026-06-13T09:30:00Z'),
        slaBreached: true,
        status: 'COMPLETED'
      },
      {
        id: 'so-2',
        openedAt,
        startedAt: null,
        completedAt: null,
        slaBreached: false,
        status: 'OPEN'
      }
    ]);
    prismaMock.serviceOrder.groupBy
      .mockResolvedValueOnce([
        { status: 'OPEN', _count: { _all: 1 } },
        { status: 'COMPLETED', _count: { _all: 1 } }
      ])
      .mockResolvedValueOnce([
        { assignedTechnicianId: 'tech-1', _count: { _all: 2 } },
        { assignedTechnicianId: null, _count: { _all: 1 } }
      ])
      .mockResolvedValueOnce([{ clientId: 'client-1', _count: { _all: 3 } }]);
    prismaMock.user.findMany.mockResolvedValueOnce([
      { id: 'tech-1', fullName: 'Maria Souza' }
    ]);
    prismaMock.client.findMany.mockResolvedValueOnce([
      { id: 'client-1', name: 'Cliente A' }
    ]);

    const result = (await service.getOverview({})) as any;

    expect(result.cards).toEqual(
      expect.objectContaining({
        totalOpen: 1,
        totalInProgress: 2,
        totalCompleted: 3,
        totalCanceled: 4,
        totalOverdue: 5,
        avgStartMinutes: 30,
        avgCompletionMinutes: 90,
        slaComplied: 6,
        slaViolated: 1
      })
    );
    expect(result.charts.byTechnician).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          technicianId: 'tech-1',
          technicianName: 'Maria Souza',
          total: 2
        }),
        expect.objectContaining({
          technicianId: null,
          technicianName: 'Nao atribuido',
          total: 1
        })
      ])
    );
    expect(result.charts.byClient).toEqual([
      expect.objectContaining({
        clientId: 'client-1',
        clientName: 'Cliente A',
        total: 3
      })
    ]);
  });

  it('deve consolidar o painel executivo com os totais financeiros', async () => {
    prismaMock.invoice.aggregate.mockResolvedValueOnce({
      _sum: { netAmount: 10000 }
    });
    prismaMock.cost.aggregate.mockResolvedValueOnce({
      _sum: { valor: 2500 }
    });

    const result = (await service.getExecutive({})) as any;

    expect(result.period).toEqual(expect.objectContaining({ label: 'Ultimos 12 meses' }));
    expect(result.summary).toEqual(
      expect.objectContaining({
        revenue: 10000,
        costs: 2500,
        profit: 7500,
        marginPercent: 75,
        billing: expect.objectContaining({
          invoiceCount: 0,
          activeContracts: 0
        })
      })
    );
    expect(result.charts.financialEvolution).toHaveLength(12);
    expect(result.recent.alerts).toEqual([]);
  });
});
