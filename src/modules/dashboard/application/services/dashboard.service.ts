import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';

import { DashboardFilterDto } from './dashboard-filter.dto';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private createPeriod(filter: DashboardFilterDto): { start: Date; end: Date; label: string } {
    const now = new Date();
    const start = filter.startDate ? new Date(filter.startDate) : new Date(now);
    const end = filter.endDate ? new Date(filter.endDate) : new Date(now);

    if (!filter.startDate) {
      start.setMonth(start.getMonth() - 11);
      start.setDate(1);
    }

    start.setHours(0, 0, 0, 0);

    if (!filter.endDate) {
      if (filter.startDate) {
        end.setTime(now.getTime());
      } else {
        end.setMonth(end.getMonth() + 1, 0);
      }
    }

    end.setHours(23, 59, 59, 999);

    return {
      start,
      end,
      label:
        filter.startDate || filter.endDate
          ? `${start.toLocaleDateString('pt-BR')} - ${end.toLocaleDateString('pt-BR')}`
          : 'Ultimos 12 meses'
    };
  }

  async getOverview(filter: DashboardFilterDto): Promise<Record<string, unknown>> {
    const where: Prisma.ServiceOrderWhereInput = {
      deletedAt: null,
      ...(filter.startDate || filter.endDate
        ? {
            openedAt: {
              ...(filter.startDate ? { gte: new Date(filter.startDate) } : {}),
              ...(filter.endDate ? { lte: new Date(filter.endDate) } : {})
            }
          }
        : {})
    };

    const now = new Date();

    const [
      totalOpen,
      totalInProgress,
      totalCompleted,
      totalCanceled,
      totalOverdue,
      totals,
      completedOrders,
      timelineByStatus,
      groupedByTechnician,
      groupedByClient
    ] = await Promise.all([
      this.prisma.serviceOrder.count({
        where: {
          ...where,
          status: 'OPEN'
        }
      }),
      this.prisma.serviceOrder.count({
        where: {
          ...where,
          status: {
            in: ['IN_PROGRESS', 'IN_TRANSIT', 'PAUSED', 'WAITING_CUSTOMER', 'WAITING_PARTS']
          }
        }
      }),
      this.prisma.serviceOrder.count({
        where: {
          ...where,
          status: 'COMPLETED'
        }
      }),
      this.prisma.serviceOrder.count({
        where: {
          ...where,
          status: 'CANCELED'
        }
      }),
      this.prisma.serviceOrder.count({
        where: {
          ...where,
          status: {
            notIn: ['COMPLETED', 'CANCELED']
          },
          slaDueAt: {
            lt: now
          }
        }
      }),
      this.prisma.serviceOrder.findMany({
        where,
        select: {
          id: true,
          openedAt: true,
          startedAt: true,
          completedAt: true,
          slaBreached: true,
          status: true
        }
      }),
      this.prisma.serviceOrder.count({
        where: {
          ...where,
          status: 'COMPLETED',
          slaBreached: false
        }
      }),
      this.prisma.serviceOrder.groupBy({
        by: ['status'],
        where,
        _count: {
          _all: true
        }
      }),
      this.prisma.serviceOrder.groupBy({
        by: ['assignedTechnicianId'],
        where: {
          ...where,
          assignedTechnicianId: {
            not: null
          }
        },
        _count: {
          _all: true
        }
      }),
      this.prisma.serviceOrder.groupBy({
        by: ['clientId'],
        where,
        _count: {
          _all: true
        }
      })
    ]);

    const startDurations = totals
      .filter((item) => item.startedAt)
      .map((item) => Number((item.startedAt!.getTime() - item.openedAt.getTime()) / 60000));

    const completionDurations = totals
      .filter((item) => item.completedAt)
      .map((item) => Number((item.completedAt!.getTime() - item.openedAt.getTime()) / 60000));

    const avgStartMinutes = startDurations.length
      ? Math.round(startDurations.reduce((a, b) => a + b, 0) / startDurations.length)
      : 0;

    const avgCompletionMinutes = completionDurations.length
      ? Math.round(completionDurations.reduce((a, b) => a + b, 0) / completionDurations.length)
      : 0;

    const slaViolated = totals.filter((item) => item.status === 'COMPLETED' && item.slaBreached).length;

    const technicianIds = groupedByTechnician
      .map((item) => item.assignedTechnicianId)
      .filter((id): id is string => Boolean(id));
    const clientIds = groupedByClient.map((item) => item.clientId);

    const [technicians, clients] = await Promise.all([
      technicianIds.length
        ? this.prisma.user.findMany({
            where: { id: { in: technicianIds } },
            select: { id: true, fullName: true }
          })
        : [],
      clientIds.length
        ? this.prisma.client.findMany({
            where: { id: { in: clientIds } },
            select: { id: true, name: true }
          })
        : []
    ]);

    const technicianMap = new Map(technicians.map((tech) => [tech.id, tech.fullName]));
    const clientMap = new Map(clients.map((client) => [client.id, client.name]));

    return {
      cards: {
        totalOpen,
        totalInProgress,
        totalCompleted,
        totalCanceled,
        totalOverdue,
        avgStartMinutes,
        avgCompletionMinutes,
        slaComplied: completedOrders,
        slaViolated
      },
      charts: {
        byStatus: timelineByStatus.map((item) => ({
          status: item.status,
          total: item._count._all
        })),
        byTechnician: groupedByTechnician
          .map((item) => ({
            technicianId: item.assignedTechnicianId,
            technicianName: item.assignedTechnicianId
              ? technicianMap.get(item.assignedTechnicianId) ?? 'Sem nome'
              : 'Nao atribuido',
            total: item._count._all
          }))
          .sort((a, b) => b.total - a.total),
        byClient: groupedByClient
          .map((item) => ({
            clientId: item.clientId,
            clientName: clientMap.get(item.clientId) ?? 'Sem nome',
            total: item._count._all
          }))
          .sort((a, b) => b.total - a.total)
      }
    };
  }

  async getExecutive(filter: DashboardFilterDto): Promise<Record<string, unknown>> {
    const period = this.createPeriod(filter);
    const now = new Date();
    const inThirtyDays = new Date(now);
    inThirtyDays.setDate(inThirtyDays.getDate() + 30);

    const serviceOrderWhere: Prisma.ServiceOrderWhereInput = {
      deletedAt: null,
      openedAt: {
        gte: period.start,
        lte: period.end
      }
    };

    const invoiceWhere: Prisma.InvoiceWhereInput = {
      issueDate: {
        gte: period.start,
        lte: period.end
      }
    };

    const invoiceRevenueWhere: Prisma.InvoiceWhereInput = {
      ...invoiceWhere,
      status: {
        not: 'CANCELED'
      }
    };

    const costWhere: Prisma.CostWhereInput = {
      dataCusto: {
        gte: period.start,
        lte: period.end
      }
    };

    const nfseWhere: Prisma.NfseWhereInput = {
      deletedAt: null,
      dataEmissao: {
        gte: period.start,
        lte: period.end
      }
    };

    const [
      serviceOrderStatusTotals,
      openOrders,
      inProgressOrders,
      completedOrders,
      canceledOrders,
      overdueOrders,
      unassignedOrders,
      revenueAggregate,
      costsAggregate,
      invoiceCount,
      invoicesCanceled,
      invoiceRows,
      costRows,
      topClientRows,
      topTechnicianRows,
      vehicleStatusTotals,
      contractStatusTotals,
      nfseStatusTotals,
      recentServiceOrders,
      recentInvoices,
      overdueServiceOrders,
      expiringContracts,
      maintenanceVehicles,
      activeContractsCount
    ] = await Promise.all([
      this.prisma.serviceOrder.groupBy({
        by: ['status'],
        where: serviceOrderWhere,
        _count: {
          _all: true
        }
      }),
      this.prisma.serviceOrder.count({
        where: {
          ...serviceOrderWhere,
          status: 'OPEN'
        }
      }),
      this.prisma.serviceOrder.count({
        where: {
          ...serviceOrderWhere,
          status: {
            in: ['IN_PROGRESS', 'IN_TRANSIT', 'PAUSED', 'WAITING_CUSTOMER', 'WAITING_PARTS']
          }
        }
      }),
      this.prisma.serviceOrder.count({
        where: {
          ...serviceOrderWhere,
          status: 'COMPLETED'
        }
      }),
      this.prisma.serviceOrder.count({
        where: {
          ...serviceOrderWhere,
          status: 'CANCELED'
        }
      }),
      this.prisma.serviceOrder.count({
        where: {
          ...serviceOrderWhere,
          status: {
            notIn: ['COMPLETED', 'CANCELED']
          },
          slaDueAt: {
            lt: now
          }
        }
      }),
      this.prisma.serviceOrder.count({
        where: {
          ...serviceOrderWhere,
          assignedTechnicianId: null
        }
      }),
      this.prisma.invoice.aggregate({
        where: invoiceRevenueWhere,
        _sum: {
          netAmount: true
        }
      }),
      this.prisma.cost.aggregate({
        where: costWhere,
        _sum: {
          valor: true
        }
      }),
      this.prisma.invoice.count({
        where: invoiceWhere
      }),
      this.prisma.invoice.count({
        where: {
          ...invoiceWhere,
          status: 'CANCELED'
        }
      }),
      this.prisma.invoice.findMany({
        where: invoiceRevenueWhere,
        select: {
          issueDate: true,
          netAmount: true
        }
      }),
      this.prisma.cost.findMany({
        where: costWhere,
        select: {
          dataCusto: true,
          valor: true,
          tipo: true
        }
      }),
      this.prisma.invoice.groupBy({
        by: ['clientId'],
        where: invoiceRevenueWhere,
        _sum: {
          netAmount: true
        },
        _count: {
          _all: true
        },
        orderBy: {
          _sum: {
            netAmount: 'desc'
          }
        },
        take: 8
      }),
      this.prisma.serviceOrder.groupBy({
        by: ['assignedTechnicianId'],
        where: {
          ...serviceOrderWhere,
          assignedTechnicianId: {
            not: null
          }
        },
        _count: {
          _all: true
        },
        orderBy: {
          _count: {
            assignedTechnicianId: 'desc'
          }
        },
        take: 8
      }),
      this.prisma.vehicle.groupBy({
        by: ['status'],
        where: {
          deletedAt: null
        },
        _count: {
          _all: true
        }
      }),
      this.prisma.contract.groupBy({
        by: ['status'],
        _count: {
          _all: true
        }
      }),
      this.prisma.nfse.groupBy({
        by: ['statusNfse'],
        where: nfseWhere,
        _count: {
          _all: true
        }
      }),
      this.prisma.serviceOrder.findMany({
        where: serviceOrderWhere,
        orderBy: {
          openedAt: 'desc'
        },
        take: 6,
        select: {
          id: true,
          orderNumber: true,
          title: true,
          priority: true,
          status: true,
          openedAt: true,
          slaDueAt: true,
          client: {
            select: {
              name: true
            }
          },
          assignedTechnician: {
            select: {
              fullName: true
            }
          }
        }
      }),
      this.prisma.invoice.findMany({
        where: invoiceWhere,
        orderBy: {
          issueDate: 'desc'
        },
        take: 6,
        select: {
          id: true,
          invoiceNumber: true,
          status: true,
          issueDate: true,
          netAmount: true,
          client: {
            select: {
              name: true
            }
          }
        }
      }),
      this.prisma.serviceOrder.findMany({
        where: {
          ...serviceOrderWhere,
          status: {
            notIn: ['COMPLETED', 'CANCELED']
          },
          slaDueAt: {
            lt: now
          }
        },
        orderBy: {
          slaDueAt: 'asc'
        },
        take: 5,
        select: {
          id: true,
          orderNumber: true,
          title: true,
          status: true,
          slaDueAt: true,
          client: {
            select: {
              name: true
            }
          }
        }
      }),
      this.prisma.contract.findMany({
        where: {
          status: 'ACTIVE',
          endDate: {
            gte: now,
            lte: inThirtyDays
          }
        },
        orderBy: {
          endDate: 'asc'
        },
        take: 5,
        select: {
          id: true,
          code: true,
          title: true,
          endDate: true,
          client: {
            select: {
              name: true
            }
          }
        }
      }),
      this.prisma.vehicle.findMany({
        where: {
          deletedAt: null,
          ativo: true,
          proximaManutencao: {
            lte: inThirtyDays
          }
        },
        orderBy: {
          proximaManutencao: 'asc'
        },
        take: 5,
        select: {
          id: true,
          placa: true,
          status: true,
          proximaManutencao: true
        }
      }),
      this.prisma.contract.count({
        where: {
          status: 'ACTIVE'
        }
      })
    ]);

    const monthKey = (value: Date): string => {
      const year = value.getFullYear();
      const month = String(value.getMonth() + 1).padStart(2, '0');
      return `${year}-${month}`;
    };

    const monthLabel = (value: string): string => {
      const [year, month] = value.split('-').map(Number);
      return new Date(year, month - 1, 1).toLocaleDateString('pt-BR', {
        month: 'short',
        year: '2-digit'
      });
    };

    const months = new Map<string, { revenue: number; costs: number }>();
    const cursor = new Date(period.start);
    cursor.setDate(1);
    cursor.setHours(0, 0, 0, 0);

    while (cursor <= period.end) {
      months.set(monthKey(cursor), { revenue: 0, costs: 0 });
      cursor.setMonth(cursor.getMonth() + 1);
    }

    for (const row of invoiceRows) {
      const key = monthKey(row.issueDate);
      const current = months.get(key);
      if (current) {
        current.revenue += Number(row.netAmount ?? 0);
      }
    }

    for (const row of costRows) {
      const key = monthKey(row.dataCusto);
      const current = months.get(key);
      if (current) {
        current.costs += Number(row.valor ?? 0);
      }
    }

    const financialEvolution = Array.from(months.entries()).map(([periodKey, values]) => ({
      period: monthLabel(periodKey),
      revenue: Number(values.revenue.toFixed(2)),
      costs: Number(values.costs.toFixed(2)),
      profit: Number((values.revenue - values.costs).toFixed(2))
    }));

    const clientIds = topClientRows.map((item) => item.clientId);
    const technicianIds = topTechnicianRows
      .map((item) => item.assignedTechnicianId)
      .filter((id): id is string => Boolean(id));

    const [clients, technicians] = await Promise.all([
      clientIds.length
        ? this.prisma.client.findMany({
            where: {
              id: {
                in: clientIds
              }
            },
            select: {
              id: true,
              name: true
            }
          })
        : [],
      technicianIds.length
        ? this.prisma.user.findMany({
            where: {
              id: {
                in: technicianIds
              }
            },
            select: {
              id: true,
              fullName: true
            }
          })
        : []
    ]);

    const clientMap = new Map(clients.map((client) => [client.id, client.name]));
    const technicianMap = new Map(technicians.map((technician) => [technician.id, technician.fullName]));

    const revenue = Number(revenueAggregate._sum.netAmount ?? 0);
    const operationalCosts = Number(costsAggregate._sum.valor ?? 0);
    const profit = revenue - operationalCosts;
    const marginPercent = revenue > 0 ? (profit / revenue) * 100 : 0;
    const totalServiceOrders = openOrders + inProgressOrders + completedOrders + canceledOrders;
    const totalNfse = nfseStatusTotals.reduce((sum, item) => sum + item._count._all, 0);
    const pendingNfse = nfseStatusTotals.find((item) => item.statusNfse === 'PENDENTE_SEFAZ')?._count._all ?? 0;

    const vehicleStatusCounts = new Map(
      vehicleStatusTotals.map((item) => [item.status, item._count._all])
    );

    const contractStatusCounts = new Map(
      contractStatusTotals.map((item) => [item.status, item._count._all])
    );

    const alerts = [
      ...(overdueServiceOrders.length
        ? [
            {
              level: 'danger',
              title: 'Ordens de servico em atraso',
              description: `${overdueServiceOrders.length} ordens ultrapassaram o SLA no periodo selecionado.`
            }
          ]
        : []),
      ...(expiringContracts.length
        ? [
            {
              level: 'warning',
              title: 'Contratos perto do vencimento',
              description: `${expiringContracts.length} contratos ativos vencem nos proximos 30 dias.`
            }
          ]
        : []),
      ...(maintenanceVehicles.length
        ? [
            {
              level: 'warning',
              title: 'Manutencao preventiva',
              description: `${maintenanceVehicles.length} veiculos precisam de revisao programada em breve.`
            }
          ]
        : []),
      ...(invoicesCanceled > 0
        ? [
            {
              level: 'info',
              title: 'Notas fiscais canceladas',
              description: `${invoicesCanceled} notas fiscais foram canceladas no periodo.`
            }
          ]
        : [])
    ];

    return {
      period,
      summary: {
        revenue,
        costs: operationalCosts,
        profit,
        marginPercent,
        serviceOrders: {
          total: totalServiceOrders,
          open: openOrders,
          inProgress: inProgressOrders,
          completed: completedOrders,
          canceled: canceledOrders,
          overdue: overdueOrders,
          unassigned: unassignedOrders
        },
        billing: {
          invoiceCount,
          invoicesCanceled,
          activeContracts: activeContractsCount,
          expiringContracts30d: expiringContracts.length,
          totalNfse,
          pendingNfse
        },
        fleet: {
          total: Array.from(vehicleStatusCounts.values()).reduce((sum, value) => sum + value, 0),
          available: vehicleStatusCounts.get('DISPONIVEL') ?? 0,
          inService: vehicleStatusCounts.get('EM_SERVICO') ?? 0,
          maintenance: vehicleStatusCounts.get('EM_MANUTENCAO') ?? 0,
          blocked: vehicleStatusCounts.get('BLOQUEADO') ?? 0,
          awaitingDocuments: vehicleStatusCounts.get('AGUARDANDO_DOCUMENTO') ?? 0
        },
        contracts: {
          draft: contractStatusCounts.get('DRAFT') ?? 0,
          active: contractStatusCounts.get('ACTIVE') ?? 0,
          suspended: contractStatusCounts.get('SUSPENDED') ?? 0,
          expired: contractStatusCounts.get('EXPIRED') ?? 0,
          canceled: contractStatusCounts.get('CANCELED') ?? 0
        }
      },
      charts: {
        financialEvolution,
        serviceOrdersByStatus: serviceOrderStatusTotals.map((item) => ({
          status: item.status,
          total: item._count._all
        })),
        vehicleStatus: Array.from(vehicleStatusCounts.entries()).map(([status, total]) => ({
          status,
          total
        })),
        contractStatus: Array.from(contractStatusCounts.entries()).map(([status, total]) => ({
          status,
          total
        })),
        nfseStatus: nfseStatusTotals.map((item) => ({
          status: item.statusNfse,
          total: item._count._all
        })),
        costsByType: costRows.reduce<Record<string, number>>((acc, row) => {
          acc[row.tipo] = (acc[row.tipo] ?? 0) + Number(row.valor ?? 0);
          return acc;
        }, {}),
        topClients: topClientRows.map((item) => ({
          clientId: item.clientId,
          clientName: clientMap.get(item.clientId) ?? 'Sem nome',
          revenue: Number(item._sum.netAmount ?? 0),
          invoices: item._count._all
        })),
        topTechnicians: topTechnicianRows.map((item) => ({
          technicianId: item.assignedTechnicianId,
          technicianName: item.assignedTechnicianId
            ? technicianMap.get(item.assignedTechnicianId) ?? 'Sem nome'
            : 'Nao atribuido',
          total: item._count._all
        }))
      },
      recent: {
        serviceOrders: recentServiceOrders.map((item) => ({
          id: item.id,
          orderNumber: item.orderNumber,
          title: item.title,
          priority: item.priority,
          status: item.status,
          clientName: item.client.name,
          technicianName: item.assignedTechnician?.fullName ?? null,
          openedAt: item.openedAt,
          slaDueAt: item.slaDueAt
        })),
        invoices: recentInvoices.map((item) => ({
          id: item.id,
          invoiceNumber: item.invoiceNumber,
          status: item.status,
          clientName: item.client.name,
          issueDate: item.issueDate,
          netAmount: Number(item.netAmount ?? 0)
        })),
        alerts
      }
    };
  }
}
