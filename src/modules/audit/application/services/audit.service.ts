import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { ListAuditLogsQueryDto } from '../dto/list-audit-logs-query.dto';
import { ListLoginHistoryQueryDto } from '../dto/list-login-history-query.dto';

import { AuditRequestContextService } from './audit-request-context.service';
import type { CreateAuditLogInput } from './create-audit-log.input';

type AuditStatus = 'SUCCESS' | 'FAILED' | 'DENIED';

type AuditSeverity = 'INFO' | 'WARN' | 'ERROR';

@Injectable()
export class AuditService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestContext: AuditRequestContextService
  ) {}

  private sanitizeValue(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map((item) => this.sanitizeValue(item));
    }

    if (!value || typeof value !== 'object') {
      return value;
    }

    const source = value as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    const sensitiveKeys = ['password', 'token', 'secret', 'authorization', 'apikey', 'api_key', 'bank'];

    for (const [key, entry] of Object.entries(source)) {
      const normalizedKey = key.toLowerCase();
      if (sensitiveKeys.some((needle) => normalizedKey.includes(needle))) {
        result[key] = '[REDACTED]';
        continue;
      }

      result[key] = this.sanitizeValue(entry);
    }

    return result;
  }

  private inferActionType(action: string): string {
    const normalized = action.toUpperCase();
    if (normalized.includes('LOGIN')) return 'AUTH';
    if (normalized.includes('LOGOUT')) return 'AUTH';
    if (normalized.includes('CREATE') || normalized.includes('ADD')) return 'CREATE';
    if (normalized.includes('UPDATE') || normalized.includes('EDIT') || normalized.includes('CHANGE')) return 'UPDATE';
    if (normalized.includes('DELETE') || normalized.includes('REMOVE') || normalized.includes('CANCEL')) return 'DELETE';
    if (normalized.includes('EXPORT')) return 'EXPORT';
    if (normalized.includes('ACCESS_DENIED')) return 'SECURITY';
    if (normalized.includes('APPROVE')) return 'APPROVE';
    if (normalized.includes('DISABLE') || normalized.includes('BLOCK')) return 'BLOCK';
    return 'EVENT';
  }

  private inferStatus(input: CreateAuditLogInput): AuditStatus {
    if (input.status) {
      return input.status;
    }

    const action = input.action.toUpperCase();
    if (action.includes('DENIED')) return 'DENIED';
    if (action.includes('FAIL') || action.includes('ERROR') || action.includes('REJECT')) return 'FAILED';
    return 'SUCCESS';
  }

  private inferDescription(input: CreateAuditLogInput): string {
    return input.description ?? input.action.replaceAll('_', ' ').toLowerCase();
  }

  private deriveChangedFields(input: CreateAuditLogInput): unknown {
    if (input.changedFields) {
      return this.sanitizeValue(input.changedFields);
    }

    const before = input.oldValues ?? input.before;
    const after = input.newValues ?? input.after;

    if (!before || !after || typeof before !== 'object' || typeof after !== 'object') {
      return null;
    }

    const beforeRecord = before as Record<string, unknown>;
    const afterRecord = after as Record<string, unknown>;
    const keys = new Set([...Object.keys(beforeRecord), ...Object.keys(afterRecord)]);
    const changed = Array.from(keys).filter((key) => JSON.stringify(beforeRecord[key]) !== JSON.stringify(afterRecord[key]));

    return changed.length ? changed : null;
  }

  private buildWhere(query: ListAuditLogsQueryDto & Record<string, any>): Prisma.AuditLogWhereInput {
    const filters: Prisma.AuditLogWhereInput[] = [];

    if (query.search) {
      filters.push({
        OR: [
          { action: { contains: query.search, mode: 'insensitive' } },
          { actionType: { contains: query.search, mode: 'insensitive' } },
          { module: { contains: query.search, mode: 'insensitive' } },
          { resource: { contains: query.search, mode: 'insensitive' } },
          { entityName: { contains: query.search, mode: 'insensitive' } },
          { entityId: { contains: query.search, mode: 'insensitive' } },
          { description: { contains: query.search, mode: 'insensitive' } },
          { userName: { contains: query.search, mode: 'insensitive' } },
          { userEmail: { contains: query.search, mode: 'insensitive' } },
          { userRole: { contains: query.search, mode: 'insensitive' } },
          { resourceId: { contains: query.search, mode: 'insensitive' } },
          { ip: { contains: query.search, mode: 'insensitive' } },
          { requestPath: { contains: query.search, mode: 'insensitive' } },
          { reason: { contains: query.search, mode: 'insensitive' } },
          {
            actor: {
              OR: [
                { fullName: { contains: query.search, mode: 'insensitive' } },
                { email: { contains: query.search, mode: 'insensitive' } }
              ]
            }
          }
        ]
      });
    }

    if (query.resource) filters.push({ resource: { contains: query.resource, mode: 'insensitive' } });
    if (query.action) filters.push({ action: { contains: query.action, mode: 'insensitive' } });
    if (query.module) filters.push({ module: { contains: query.module, mode: 'insensitive' } });
    if (query.entityName) filters.push({ entityName: { contains: query.entityName, mode: 'insensitive' } });
    if (query.entityId) filters.push({ entityId: { contains: query.entityId, mode: 'insensitive' } });
    if (query.actionType) filters.push({ actionType: { contains: query.actionType, mode: 'insensitive' } });
    if (query.status) filters.push({ status: query.status });
    if (query.severity) filters.push({ severity: query.severity });
    if (query.actorEmail) filters.push({ userEmail: { contains: query.actorEmail, mode: 'insensitive' } });
    if (query.userName) filters.push({ userName: { contains: query.userName, mode: 'insensitive' } });
    if (query.userRole) filters.push({ userRole: { contains: query.userRole, mode: 'insensitive' } });
    if (query.ip) filters.push({ OR: [{ ip: { contains: query.ip, mode: 'insensitive' } }, { ipAddress: { contains: query.ip, mode: 'insensitive' } }] });
    if (query.userAgent) filters.push({ userAgent: { contains: query.userAgent, mode: 'insensitive' } });
    if (query.requestPath) filters.push({ requestPath: { contains: query.requestPath, mode: 'insensitive' } });

    const createdAt: Prisma.DateTimeFilter = {};
    if (query.startDate) createdAt.gte = new Date(query.startDate);
    if (query.endDate) createdAt.lte = new Date(query.endDate);
    if (Object.keys(createdAt).length > 0) filters.push({ createdAt });

    if (!filters.length) return {};
    return { AND: filters };
  }

  private resolveOrderBy(sort?: string): Prisma.AuditLogOrderByWithRelationInput {
    if (!sort) return { createdAt: 'desc' };

    const [field, direction] = sort.split(':');
    const safeDirection = direction === 'asc' ? 'asc' : 'desc';
    const allowedFields = new Set(['createdAt', 'action', 'module', 'resource', 'severity', 'status']);

    if (!allowedFields.has(field)) return { createdAt: 'desc' };
    return { [field]: safeDirection } as Prisma.AuditLogOrderByWithRelationInput;
  }

  async register(input: CreateAuditLogInput): Promise<void> {
    const context = input.request ?? this.requestContext.get();
    const actorId = input.actorId ?? context?.user?.id;
    const userName = input.userName ?? context?.user?.fullName;
    const userEmail = input.userEmail ?? context?.user?.email;
    const userRole = input.userRole ?? context?.user?.roles?.[0];
    const resource = input.resource;
    const module = input.module ?? input.resource;
    const entityName = input.entityName ?? input.resource;
    const entityId = input.entityId ?? input.resourceId;
    const description = this.inferDescription(input);
    const actionType = input.actionType ?? this.inferActionType(input.action);
    const status = this.inferStatus(input);
    const ip = input.ip ?? input.ipAddress ?? context?.ip;
    const userAgent = input.userAgent ?? context?.userAgent;
    const requestMethod = input.requestMethod ?? context?.method;
    const requestPath = input.requestPath ?? context?.path;
    const changedFields = this.deriveChangedFields(input);
    const oldValues = this.sanitizeValue(input.oldValues ?? input.before);
    const newValues = this.sanitizeValue(input.newValues ?? input.after);
    const metadata = this.sanitizeValue({
      ...(input.metadata ?? {}),
      requestId: context?.requestId
    });

    await this.prisma.auditLog.create({
      data: {
        eventId: randomUUID(),
        actorId,
        userName,
        userEmail,
        userRole,
        action: input.action,
        actionType,
        module,
        resource,
        entityName,
        entityId,
        description,
        before: oldValues as Prisma.InputJsonValue | undefined,
        oldValues: oldValues as Prisma.InputJsonValue | undefined,
        after: newValues as Prisma.InputJsonValue | undefined,
        newValues: newValues as Prisma.InputJsonValue | undefined,
        changedFields: changedFields as Prisma.InputJsonValue | undefined,
        metadata: metadata as Prisma.InputJsonValue | undefined,
        severity: input.severity ?? 'INFO',
        status,
        ip,
        ipAddress: ip,
        userAgent,
        requestMethod,
        requestPath,
        reason: input.reason,
        errorMessage: input.errorMessage
      }
    });
  }

  async findAuditLogs(query: ListAuditLogsQueryDto): Promise<{
    items: unknown[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const where = this.buildWhere(query);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        include: {
          actor: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: this.resolveOrderBy(query.sort)
      }),
      this.prisma.auditLog.count({ where })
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

  async findAuditLogById(id: string): Promise<unknown | null> {
    return this.prisma.auditLog.findUnique({
      where: { id },
      include: {
        actor: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        }
      }
    });
  }

  async summarizeAuditLogs(query: ListAuditLogsQueryDto): Promise<{
    total: number;
    uniqueActors: number;
    last24Hours: number;
    criticalEvents: number;
    securityEvents: number;
    administrativeEvents: number;
    loginFailures: number;
    accessDenied: number;
    permissionChanges: number;
    deletions: number;
    bySeverity: Array<{ severity: string; total: number }>;
    byStatus: Array<{ status: string; total: number }>;
    topModules: Array<{ module: string; total: number }>;
    topActions: Array<{ action: string; total: number }>;
  }> {
    const where = this.buildWhere(query);
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentWhere: Prisma.AuditLogWhereInput = {
      AND: [where, { createdAt: { gte: last24Hours } }]
    };

    const [total, uniqueActors, recentCount, severityGroups, statusGroups, moduleGroups, actionGroups] =
      await this.prisma.$transaction([
        this.prisma.auditLog.count({ where }),
        this.prisma.auditLog.findMany({
          where: {
            ...where,
            actorId: { not: null }
          },
          distinct: ['actorId'],
          select: { actorId: true }
        }),
        this.prisma.auditLog.count({ where: recentWhere }),
        this.prisma.auditLog.groupBy({
          by: ['severity'],
          where,
          take: 5,
          orderBy: {
            _count: {
              severity: 'desc'
            }
          },
          _count: {
            _all: true
          }
        }),
        this.prisma.auditLog.groupBy({
          by: ['status'],
          where,
          take: 5,
          orderBy: {
            _count: {
              status: 'desc'
            }
          },
          _count: {
            _all: true
          }
        }),
        this.prisma.auditLog.groupBy({
          by: ['module'],
          where,
          take: 5,
          orderBy: {
            _count: {
              module: 'desc'
            }
          },
          _count: {
            _all: true
          }
        }),
        this.prisma.auditLog.groupBy({
          by: ['action'],
          where,
          take: 5,
          orderBy: {
            _count: {
              action: 'desc'
            }
          },
          _count: {
            _all: true
          }
        })
      ]);

    return {
      total,
      uniqueActors: uniqueActors.length,
      last24Hours: recentCount,
      criticalEvents: await this.prisma.auditLog.count({ where: { AND: [where, { severity: 'ERROR' }] } }),
      securityEvents: await this.prisma.auditLog.count({ where: { AND: [where, { OR: [{ module: { contains: 'auth', mode: 'insensitive' } }, { action: { contains: 'AUTH_', mode: 'insensitive' } }] }] } }),
      administrativeEvents: await this.prisma.auditLog.count({ where: { AND: [where, { OR: [{ module: { in: ['users', 'settings'] } }, { action: { contains: 'ROLE', mode: 'insensitive' } }] }] } }),
      loginFailures: await this.prisma.auditLog.count({ where: { AND: [where, { action: { contains: 'LOGIN_FAILED', mode: 'insensitive' } }] } }),
      accessDenied: await this.prisma.auditLog.count({ where: { AND: [where, { action: { contains: 'ACCESS_DENIED', mode: 'insensitive' } }] } }),
      permissionChanges: await this.prisma.auditLog.count({ where: { AND: [where, { OR: [{ action: { contains: 'PERMISSION', mode: 'insensitive' } }, { action: { contains: 'ROLE', mode: 'insensitive' } }] }] } }),
      deletions: await this.prisma.auditLog.count({ where: { AND: [where, { OR: [{ action: { contains: 'DELETE', mode: 'insensitive' } }, { action: { contains: 'REMOVE', mode: 'insensitive' } }] }] } }),
      bySeverity: severityGroups.map((group) => ({
        severity: group.severity,
        total: ((group._count as { _all?: number } | undefined)?._all ?? 0)
      })),
      byStatus: statusGroups.map((group) => ({
        status: group.status,
        total: ((group._count as { _all?: number } | undefined)?._all ?? 0)
      })),
      topModules: moduleGroups
        .filter((group) => Boolean(group.module))
        .map((group) => ({
          module: group.module ?? 'unknown',
          total: ((group._count as { _all?: number } | undefined)?._all ?? 0)
        })),
      topActions: actionGroups.map((group) => ({
        action: group.action,
        total: ((group._count as { _all?: number } | undefined)?._all ?? 0)
      }))
    };
  }

  async exportAuditLogsCsv(query: ListAuditLogsQueryDto): Promise<string> {
    const where = this.buildWhere(query);
    const rows: any[] = await this.prisma.auditLog.findMany({
      where,
      include: {
        actor: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        }
      },
      orderBy: this.resolveOrderBy(query.sort),
      take: 5000
    });

    const csvEscape = (value: unknown): string => {
      const text =
        value === null || value === undefined
          ? ''
          : typeof value === 'string'
            ? value
            : JSON.stringify(value);

      return `"${text.replaceAll('"', '""')}"`;
    };

    const columns = [
      'createdAt',
      'eventId',
      'userName',
      'userEmail',
      'userRole',
      'action',
      'actionType',
      'module',
      'resource',
      'entityName',
      'entityId',
      'description',
      'status',
      'severity',
      'ip',
      'requestMethod',
      'requestPath',
      'before',
      'after',
      'changedFields',
      'metadata'
    ];

    const lines = [
      columns.join(','),
      ...rows.map((row) =>
        [
          csvEscape(row.createdAt.toISOString()),
          csvEscape(row.eventId),
          csvEscape(row.userName ?? row.actor?.fullName ?? 'System'),
          csvEscape(row.userEmail ?? row.actor?.email ?? ''),
          csvEscape(row.userRole ?? ''),
          csvEscape(row.action),
          csvEscape(row.actionType),
          csvEscape(row.module ?? ''),
          csvEscape(row.resource),
          csvEscape(row.entityName ?? ''),
          csvEscape(row.entityId ?? row.resourceId ?? ''),
          csvEscape(row.description ?? ''),
          csvEscape(row.status),
          csvEscape(row.severity),
          csvEscape(row.ipAddress ?? row.ip ?? ''),
          csvEscape(row.requestMethod ?? ''),
          csvEscape(row.requestPath ?? ''),
          csvEscape(row.before ?? ''),
          csvEscape(row.after ?? ''),
          csvEscape(row.changedFields ?? ''),
          csvEscape(row.metadata ?? '')
        ].join(',')
      )
    ];

    return `\uFEFF${lines.join('\n')}`;
  }

  async findLoginHistory(query: ListLoginHistoryQueryDto): Promise<{
    items: unknown[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const where = {
      ...(query.email ? { email: { contains: query.email, mode: 'insensitive' as const } } : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.loginHistory.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: {
          createdAt: 'desc'
        }
      }),
      this.prisma.loginHistory.count({ where })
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
}
