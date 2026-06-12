import {
  ConflictException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { Prisma, type AssetMaintenanceStatus } from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../audit/application/services/audit.service';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import {
  CreateAssetDto,
  ListAssetsQueryDto,
  RegisterAssetMaintenanceDto,
  RegisterInventoryTransactionDto,
  UpdateAssetDto
} from '../dto/assets.dto';

@Injectable()
export class AssetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
  ) {}

  async create(dto: CreateAssetDto, actor: JwtUserPayload): Promise<Record<string, unknown>> {
    await this.ensureUniqueCode(dto.code);
    await this.ensureUniqueSerial(dto.serialNumber);

    const created = await this.prisma.asset.create({
      data: {
        code: dto.code,
        name: dto.name,
        category: dto.category,
        description: dto.description,
        serialNumber: dto.serialNumber,
        brand: dto.brand,
        model: dto.model,
        status: dto.status,
        condition: dto.condition,
        acquisitionDate: dto.acquisitionDate ? new Date(dto.acquisitionDate) : undefined,
        acquisitionCost: dto.acquisitionCost,
        warrantyUntil: dto.warrantyUntil ? new Date(dto.warrantyUntil) : undefined,
        depreciationEndDate: dto.depreciationEndDate ? new Date(dto.depreciationEndDate) : undefined,
        location: dto.location,
        supplierId: dto.supplierId,
        clientId: dto.clientId,
        contractId: dto.contractId,
        assignedTeamId: dto.assignedTeamId,
        assignedTechnicianId: dto.assignedTechnicianId,
        nextPreventiveAt: dto.nextPreventiveAt ? new Date(dto.nextPreventiveAt) : undefined,
        active: dto.active
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'ASSET_CREATED',
      actionType: 'CREATE',
      module: 'assets',
      resource: 'asset',
      resourceId: created.id,
      entityName: 'Asset',
      entityId: created.id,
      description: `Ativo ${created.code} cadastrado`,
      status: 'SUCCESS',
      after: {
        id: created.id,
        code: created.code,
        name: created.name,
        category: created.category,
        status: created.status,
        active: created.active
      }
    });

    return created;
  }

  async findAll(query: ListAssetsQueryDto): Promise<{
    items: Record<string, unknown>[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const where = this.buildAssetWhere(query);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.asset.findMany({
        where,
        include: {
          supplier: {
            select: {
              id: true,
              name: true,
              taxId: true
            }
          }
        },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: this.buildOrderBy(query.sort)
      }),
      this.prisma.asset.count({ where })
    ]);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  }

  async summary(): Promise<{
    total: number;
    available: number;
    inUse: number;
    maintenance: number;
    inactive: number;
    retired: number;
    dueSoon: number;
    overdueMaintenance: number;
    totalValue: number;
    unassigned: number;
    alertAssets: number;
  }> {
    const now = new Date();
    const [assets, totalValueRows] = await Promise.all([
      this.prisma.asset.findMany({
        where: { deletedAt: null },
        select: {
          status: true,
          condition: true,
          acquisitionCost: true,
          assignedTechnicianId: true,
          nextPreventiveAt: true
        }
      }),
      this.prisma.asset.aggregate({
        where: { deletedAt: null },
        _sum: {
          acquisitionCost: true
        }
      })
    ]);

    const summary = assets.reduce(
      (acc, asset) => {
        const dueDate = asset.nextPreventiveAt;
        const dueTime = dueDate ? new Date(dueDate).getTime() : null;
        const nowTime = now.getTime();

        acc.total += 1;
        acc.available += asset.status === 'IN_STOCK' ? 1 : 0;
        acc.inUse += asset.status === 'IN_USE' ? 1 : 0;
        acc.maintenance += asset.status === 'MAINTENANCE' ? 1 : 0;
        acc.inactive += asset.status === 'RETIRED' ? 1 : 0;
        acc.retired += asset.status === 'DISPOSED' ? 1 : 0;
        acc.unassigned += asset.assignedTechnicianId ? 0 : 1;
        acc.alertAssets += asset.condition === 'POOR' || asset.condition === 'DAMAGED' ? 1 : 0;
        acc.overdueMaintenance += dueTime != null && dueTime < nowTime ? 1 : 0;
        acc.dueSoon += dueTime != null && dueTime >= nowTime && dueTime - nowTime <= 1000 * 60 * 60 * 24 * 30 ? 1 : 0;
        return acc;
      },
      {
        total: 0,
        available: 0,
        inUse: 0,
        maintenance: 0,
        inactive: 0,
        retired: 0,
        dueSoon: 0,
        overdueMaintenance: 0,
        totalValue: 0,
        unassigned: 0,
        alertAssets: 0
      }
    );

    summary.totalValue = Number(totalValueRows._sum.acquisitionCost ?? 0);

    return summary;
  }

  async reports(query: ListAssetsQueryDto): Promise<{
    period: { search?: string; status?: string; category?: string };
    totals: {
      total: number;
      available: number;
      inUse: number;
      maintenance: number;
      inactive: number;
      retired: number;
      dueSoon: number;
      overdueMaintenance: number;
      totalValue: number;
      unassigned: number;
      alertAssets: number;
    };
    byCategory: Array<{
      category: string;
      total: number;
      totalValue: number;
      active: number;
      maintenance: number;
      retired: number;
    }>;
    byStatus: Array<{
      status: string;
      total: number;
      totalValue: number;
    }>;
    byResponsible: Array<{
      assignedTechnicianId: string | null;
      assignedTechnicianName: string;
      total: number;
      totalValue: number;
      active: number;
      maintenance: number;
    }>;
  }> {
    const where = this.buildAssetWhere(query);

    const [assets, categoryGroups, statusGroups, responsibleGroups, aggregate] = await Promise.all([
      this.prisma.asset.findMany({
        where,
        select: {
          status: true,
          condition: true,
          category: true,
          acquisitionCost: true,
          assignedTechnicianId: true,
          nextPreventiveAt: true,
          lastMaintenanceAt: true
        }
      }),
      this.prisma.asset.groupBy({
        by: ['category'],
        where,
        _count: { _all: true },
        _sum: { acquisitionCost: true }
      }),
      this.prisma.asset.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
        _sum: { acquisitionCost: true }
      }),
      this.prisma.asset.groupBy({
        by: ['assignedTechnicianId'],
        where,
        _count: { _all: true },
        _sum: { acquisitionCost: true }
      }),
      this.prisma.asset.aggregate({
        where,
        _sum: {
          acquisitionCost: true
        }
      })
    ]);

    const responsibleIds = responsibleGroups
      .map((entry) => entry.assignedTechnicianId)
      .filter((value): value is string => Boolean(value));

    const userRecords = responsibleIds.length
      ? await this.prisma.user.findMany({
          where: {
            id: {
              in: responsibleIds
            }
          },
          select: {
            id: true,
            fullName: true
          }
        })
      : [];

    const userNameById = new Map(userRecords.map((user) => [user.id, user.fullName]));
    const now = new Date().getTime();

    const totals = assets.reduce(
      (acc, asset) => {
        const dueDate = asset.nextPreventiveAt;
        const dueTime = dueDate ? new Date(dueDate).getTime() : null;

        acc.total += 1;
        acc.available += asset.status === 'IN_STOCK' ? 1 : 0;
        acc.inUse += asset.status === 'IN_USE' ? 1 : 0;
        acc.maintenance += asset.status === 'MAINTENANCE' ? 1 : 0;
        acc.inactive += asset.status === 'RETIRED' ? 1 : 0;
        acc.retired += asset.status === 'DISPOSED' ? 1 : 0;
        acc.unassigned += asset.assignedTechnicianId ? 0 : 1;
        acc.alertAssets += asset.condition === 'POOR' || asset.condition === 'DAMAGED' ? 1 : 0;
        acc.overdueMaintenance += dueTime != null && dueTime < now ? 1 : 0;
        acc.dueSoon += dueTime != null && dueTime >= now && dueTime - now <= 1000 * 60 * 60 * 24 * 30 ? 1 : 0;
        return acc;
      },
      {
        total: 0,
        available: 0,
        inUse: 0,
        maintenance: 0,
        inactive: 0,
        retired: 0,
        dueSoon: 0,
        overdueMaintenance: 0,
        totalValue: 0,
        unassigned: 0,
        alertAssets: 0
      }
    );

    totals.totalValue = Number(aggregate._sum.acquisitionCost ?? 0);

    return {
      period: {
        search: query.search,
        status: query.status,
        category: query.category
      },
      totals,
      byCategory: categoryGroups
        .map((entry) => ({
          category: entry.category,
          total: entry._count._all,
          totalValue: Number(entry._sum.acquisitionCost ?? 0),
          active: assets.filter((asset) => asset.category === entry.category && asset.status === 'IN_STOCK').length,
          maintenance: assets.filter((asset) => asset.category === entry.category && asset.status === 'MAINTENANCE').length,
          retired: assets.filter((asset) => asset.category === entry.category && asset.status === 'DISPOSED').length
        }))
        .sort((a, b) => b.total - a.total),
      byStatus: statusGroups
        .map((entry) => ({
          status: entry.status,
          total: entry._count._all,
          totalValue: Number(entry._sum.acquisitionCost ?? 0)
        }))
        .sort((a, b) => b.total - a.total),
      byResponsible: responsibleGroups
        .map((entry) => ({
          assignedTechnicianId: entry.assignedTechnicianId,
          assignedTechnicianName: entry.assignedTechnicianId ? userNameById.get(entry.assignedTechnicianId) ?? 'Responsável não informado' : 'Sem responsável',
          total: entry._count._all,
          totalValue: Number(entry._sum.acquisitionCost ?? 0),
          active: assets.filter((asset) => asset.assignedTechnicianId === entry.assignedTechnicianId && asset.status === 'IN_STOCK').length,
          maintenance: assets.filter((asset) => asset.assignedTechnicianId === entry.assignedTechnicianId && asset.status === 'MAINTENANCE').length
        }))
        .sort((a, b) => b.total - a.total)
    };
  }

  async findById(id: string): Promise<Record<string, unknown>> {
    const asset = await this.prisma.asset.findFirst({
      where: { id, deletedAt: null },
      include: {
        supplier: true,
        maintenances: {
          orderBy: { createdAt: 'desc' },
          take: 20
        },
        inventoryTransactions: {
          orderBy: { occurredAt: 'desc' },
          take: 30
        }
      }
    });

    if (!asset) {
      throw new NotFoundException('Ativo nao encontrado');
    }

    return asset;
  }

  async update(
    id: string,
    dto: UpdateAssetDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const existing = await this.prisma.asset.findFirst({
      where: { id, deletedAt: null }
    });

    if (!existing) {
      throw new NotFoundException('Ativo nao encontrado');
    }

    if (dto.code && dto.code !== existing.code) {
      await this.ensureUniqueCode(dto.code);
    }

    if (dto.serialNumber && dto.serialNumber !== existing.serialNumber) {
      await this.ensureUniqueSerial(dto.serialNumber);
    }

    const updated = await this.prisma.asset.update({
      where: { id },
      data: {
        code: dto.code,
        name: dto.name,
        category: dto.category,
        description: dto.description,
        serialNumber: dto.serialNumber,
        brand: dto.brand,
        model: dto.model,
        status: dto.status,
        condition: dto.condition,
        acquisitionDate: dto.acquisitionDate ? new Date(dto.acquisitionDate) : undefined,
        acquisitionCost: dto.acquisitionCost,
        warrantyUntil: dto.warrantyUntil ? new Date(dto.warrantyUntil) : undefined,
        depreciationEndDate: dto.depreciationEndDate ? new Date(dto.depreciationEndDate) : undefined,
        location: dto.location,
        supplierId: dto.supplierId,
        clientId: dto.clientId,
        contractId: dto.contractId,
        assignedTeamId: dto.assignedTeamId,
        assignedTechnicianId: dto.assignedTechnicianId,
        nextPreventiveAt: dto.nextPreventiveAt ? new Date(dto.nextPreventiveAt) : undefined,
        lastMaintenanceAt: dto.lastMaintenanceAt ? new Date(dto.lastMaintenanceAt) : undefined,
        active: dto.active
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'ASSET_UPDATED',
      actionType: 'UPDATE',
      module: 'assets',
      resource: 'asset',
      resourceId: id,
      entityName: 'Asset',
      entityId: id,
      description: `Ativo ${existing.code} atualizado`,
      status: 'SUCCESS',
      before: {
        id: existing.id,
        code: existing.code,
        name: existing.name,
        status: existing.status
      },
      after: {
        id: updated.id,
        code: updated.code,
        name: updated.name,
        status: updated.status,
        active: updated.active
      }
    });

    return updated;
  }

  async remove(id: string, actor: JwtUserPayload): Promise<void> {
    const existing = await this.prisma.asset.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        status: true,
        location: true,
        active: true
      }
    });

    if (!existing) {
      throw new NotFoundException('Ativo nao encontrado');
    }

    await this.prisma.asset.update({
      where: { id },
      data: {
        active: false,
        deletedAt: new Date()
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'ASSET_SOFT_DELETED',
      actionType: 'DELETE',
      module: 'assets',
      resource: 'asset',
      resourceId: id,
      entityName: 'Asset',
      entityId: id,
      description: `Ativo ${existing.code} removido logicamente`,
      status: 'SUCCESS',
      before: {
        id: existing.id,
        code: existing.code,
        name: existing.name,
        category: existing.category,
        status: existing.status,
        location: existing.location,
        active: existing.active
      },
      after: {
        id: existing.id,
        code: existing.code,
        name: existing.name,
        category: existing.category,
        status: 'INACTIVE',
        location: existing.location,
        active: false
      }
    });
  }

  async registerMaintenance(
    assetId: string,
    dto: RegisterAssetMaintenanceDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const asset = await this.prisma.asset.findFirst({
      where: { id: assetId, deletedAt: null },
      select: {
        id: true,
        code: true,
        name: true,
        status: true,
        location: true
      }
    });

    if (!asset) {
      throw new NotFoundException('Ativo nao encontrado');
    }

    const status: AssetMaintenanceStatus =
      dto.status ?? (dto.finishedAt ? 'COMPLETED' : 'SCHEDULED');

    const maintenance = await this.prisma.assetMaintenance.create({
      data: {
        assetId,
        type: dto.type,
        status,
        scheduledAt: new Date(dto.scheduledAt),
        startedAt: dto.startedAt ? new Date(dto.startedAt) : undefined,
        finishedAt: dto.finishedAt ? new Date(dto.finishedAt) : undefined,
        performedById: dto.performedById ?? actor.sub,
        description: dto.description,
        cost: dto.cost,
        notes: dto.notes
      }
    });

    if (maintenance.finishedAt) {
      await this.prisma.asset.update({
        where: { id: assetId },
        data: {
          lastMaintenanceAt: maintenance.finishedAt,
          status: 'IN_STOCK'
        }
      });
    } else if (status === 'IN_PROGRESS') {
      await this.prisma.asset.update({
        where: { id: assetId },
        data: {
          status: 'MAINTENANCE'
        }
      });
    }

    await this.auditService.register({
      actorId: actor.sub,
      action: 'ASSET_MAINTENANCE_REGISTERED',
      actionType: 'CREATE',
      module: 'assets',
      resource: 'asset',
      resourceId: assetId,
      entityName: 'AssetMaintenance',
      entityId: maintenance.id,
      description: `Manutencao registrada para o ativo ${asset.code}`,
      status: 'SUCCESS',
      before: {
        assetId: asset.id,
        code: asset.code,
        name: asset.name,
        status: asset.status,
        location: asset.location
      },
      after: {
        maintenanceId: maintenance.id,
        assetId: asset.id,
        type: maintenance.type,
        status: maintenance.status,
        scheduledAt: maintenance.scheduledAt,
        startedAt: maintenance.startedAt,
        finishedAt: maintenance.finishedAt,
        cost: maintenance.cost
      },
      metadata: {
        maintenanceId: maintenance.id,
        status: maintenance.status,
        type: maintenance.type
      }
    });

    return maintenance;
  }

  async registerInventoryTransaction(
    assetId: string,
    dto: RegisterInventoryTransactionDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const asset = await this.prisma.asset.findFirst({
      where: { id: assetId, deletedAt: null },
      select: {
        id: true,
        code: true,
        name: true,
        status: true,
        location: true
      }
    });

    if (!asset) {
      throw new NotFoundException('Ativo nao encontrado');
    }

    const transaction = await this.prisma.inventoryTransaction.create({
      data: {
        assetId,
        type: dto.type,
        quantity: dto.quantity,
        fromLocation: dto.fromLocation,
        toLocation: dto.toLocation,
        reference: dto.reference,
        notes: dto.notes,
        recordedById: actor.sub,
        occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined
      }
    });

    await this.prisma.asset.update({
      where: { id: assetId },
      data: {
        location: dto.toLocation ?? asset.location,
        status: this.resolveAssetStatusAfterTransaction(dto.type, asset.status)
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'ASSET_INVENTORY_TRANSACTION_REGISTERED',
      actionType: 'UPDATE',
      module: 'assets',
      resource: 'asset',
      resourceId: assetId,
      entityName: 'InventoryTransaction',
      entityId: transaction.id,
      description: `Movimentacao de estoque registrada para o ativo ${asset.code}`,
      status: 'SUCCESS',
      before: {
        assetId: asset.id,
        code: asset.code,
        name: asset.name,
        status: asset.status,
        location: asset.location
      },
      after: {
        transactionId: transaction.id,
        assetId: asset.id,
        type: transaction.type,
        quantity: transaction.quantity,
        fromLocation: transaction.fromLocation,
        toLocation: transaction.toLocation,
        reference: transaction.reference
      },
      metadata: {
        transactionId: transaction.id,
        type: transaction.type,
        quantity: transaction.quantity
      }
    });

    return transaction;
  }

  private buildOrderBy(sort?: string): Prisma.AssetOrderByWithRelationInput {
    if (!sort) {
      return { createdAt: 'desc' };
    }

    const [field, direction] = sort.split(':');
    const allowedFields = new Set([
      'createdAt',
      'updatedAt',
      'code',
      'name',
      'category',
      'status',
      'nextPreventiveAt'
    ]);
    const safeField = allowedFields.has(field) ? field : 'createdAt';
    const safeDirection: Prisma.SortOrder = direction === 'asc' ? 'asc' : 'desc';

    return { [safeField]: safeDirection } as Prisma.AssetOrderByWithRelationInput;
  }

  private buildAssetWhere(query: ListAssetsQueryDto): Prisma.AssetWhereInput {
    return {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.supplierId ? { supplierId: query.supplierId } : {}),
      ...(typeof query.active === 'boolean' ? { active: query.active } : {}),
      ...(query.search
        ? {
            OR: [
              { code: { contains: query.search, mode: 'insensitive' } },
              { name: { contains: query.search, mode: 'insensitive' } },
              { serialNumber: { contains: query.search, mode: 'insensitive' } },
              { brand: { contains: query.search, mode: 'insensitive' } },
              { model: { contains: query.search, mode: 'insensitive' } }
            ]
          }
        : {})
    };
  }

  private async ensureUniqueCode(code: string): Promise<void> {
    const existing = await this.prisma.asset.findUnique({
      where: { code },
      select: { id: true }
    });
    if (existing) {
      throw new ConflictException('Codigo de ativo ja cadastrado');
    }
  }

  private async ensureUniqueSerial(serialNumber?: string): Promise<void> {
    if (!serialNumber) {
      return;
    }

    const existing = await this.prisma.asset.findFirst({
      where: { serialNumber },
      select: { id: true }
    });
    if (existing) {
      throw new ConflictException('Numero de serie ja cadastrado');
    }
  }

  private resolveAssetStatusAfterTransaction(
    type: RegisterInventoryTransactionDto['type'],
    currentStatus: string
  ): 'IN_STOCK' | 'IN_USE' | 'MAINTENANCE' | 'RETIRED' | 'DISPOSED' {
    if (type === 'INBOUND') {
      return 'IN_STOCK';
    }
    if (type === 'OUTBOUND') {
      return 'IN_USE';
    }
    if (type === 'TRANSFER') {
      return currentStatus as 'IN_STOCK' | 'IN_USE' | 'MAINTENANCE' | 'RETIRED' | 'DISPOSED';
    }
    return currentStatus as 'IN_STOCK' | 'IN_USE' | 'MAINTENANCE' | 'RETIRED' | 'DISPOSED';
  }
}
