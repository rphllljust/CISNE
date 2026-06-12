import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import {
  NotificationChannel,
  NotificationSeverity,
  NotificationReadState as NotificationState,
  Priority,
  Prisma,
  type Notification
} from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../audit/application/services/audit.service';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import { ListNotificationsQueryDto } from '../dto/list-notifications-query.dto';
import { UpdateNotificationPreferencesDto } from '../dto/update-notification-preferences.dto';

/**
 * Templates de mensagem automatizada para WhatsApp/SMS.
 * Mantidos para compatibilidade com o fluxo atual de OS.
 */
export const MESSAGE_TEMPLATES = {
  OS_ABERTA: (params: { cliente: string; os: string; categoria: string; data: string; link: string }) =>
    `Oi ${params.cliente}, sua Ordem de Servico #${params.os} foi registrada.\nCategoria: ${params.categoria}\nData estimada: ${params.data}\nAcompanhe: ${params.link}`,

  SAIDA_TECNICO: (params: { tecnico: string; os: string; tempo: string; endereco: string }) =>
    `${params.tecnico} saiu para sua OS #${params.os}.\nTempo estimado: ${params.tempo} minutos\nLocalizacao: ${params.endereco}`,

  EM_ANDAMENTO: (params: { os: string; valor: string }) =>
    `Tecnico iniciou o atendimento em sua OS #${params.os}.\nValor estimado: R$ ${params.valor}`,

  CONCLUSAO: (params: { os: string; tempo: string; valor: string }) =>
    `OS #${params.os} finalizada!\nTempo total: ${params.tempo}\nValor cobrado: R$ ${params.valor}\nProximas etapas: faturamento`,

  PAGAMENTO_PENDENTE: (params: { os: string; valor: string; link: string }) =>
    `Sua OS #${params.os} aguarda pagamento.\nValor: R$ ${params.valor}\nPagar agora: ${params.link}`,

  SLACK_NOVA_OS: (params: {
    cliente: string;
    endereco: string;
    categoria: string;
    data: string;
    valor: string;
  }) =>
    `Nova OS recebida\nCliente: ${params.cliente}\nLocalizacao: ${params.endereco}\nServico: ${params.categoria}\nPrazo: ${params.data}\nValor: R$ ${params.valor}`,

  SLACK_OS_ATRASO: (params: { os: string; tempo: string; status: string }) =>
    `OS #${params.os} em atraso\nSLA vencido em: ${params.tempo}\nStatus: ${params.status}`,

  SLACK_FATURAMENTO: (params: { os: string; valor: string; link: string }) =>
    `OS #${params.os} pronta para faturar\nValor: R$ ${params.valor}\nNFS-e gerada: ${params.link}`
} as const;

type NotificationVisibilityActor = Pick<JwtUserPayload, 'sub' | 'email' | 'fullName' | 'roles' | 'permissions'>;

type NotificationSourceCategory =
  | 'OPERATIONAL'
  | 'SLA'
  | 'SERVICE'
  | 'FINANCIAL'
  | 'FISCAL'
  | 'MAINTENANCE'
  | 'CONTRACT'
  | 'ASSET'
  | 'SUPPLIER'
  | 'SERVICE_ORDER'
  | 'ITSM'
  | 'SECURITY'
  | 'GOVERNANCE'
  | 'SYSTEM';

interface CreateNotificationInput {
  title: string;
  message: string;
  type: string;
  category?: NotificationSourceCategory;
  module?: string;
  priority?: Priority;
  severity?: NotificationSeverity;
  recipientUserId?: string | null;
  recipientRole?: string | null;
  relatedEntity?: string | null;
  relatedEntityId?: string | null;
  actionUrl?: string | null;
  metadata?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  createdById?: string | null;
  state?: NotificationState;
  actionRequired?: boolean;
  dedupeKey?: string | null;
  expiresAt?: Date | string | null;
}

interface NotificationView {
  id: string;
  title: string;
  message: string;
  type: string;
  category: NotificationSourceCategory | null;
  module: string | null;
  priority: Priority;
  severity: NotificationSeverity;
  status: NotificationState;
  deliveryStatus: string;
  recipientUserId: string | null;
  recipientRole: string | null;
  relatedEntity: string | null;
  relatedEntityId: string | null;
  actionUrl: string | null;
  metadata: Prisma.JsonValue | null;
  payload: Prisma.JsonValue | null;
  readAt: Date | null;
  archivedAt: Date | null;
  resolvedAt: Date | null;
  expiresAt: Date | null;
  actionRequired: boolean;
  createdAt: Date;
  updatedAt: Date;
  sentAt: Date | null;
  createdById: string | null;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private lastSyncAt = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
  ) {}

  private normalizeRole(role: string): string {
    const aliases: Record<string, string> = {
      ADMIN: 'SUPER_ADMIN',
      MANAGER: 'OPERATIONS_MANAGER',
      OPERACOES_MANAGER: 'OPERATIONS_MANAGER',
      FINANCIAL_MANAGER: 'OPERATIONS_MANAGER'
    };

    return aliases[role] ?? role;
  }

  private normalizeActor(actor: NotificationVisibilityActor): NotificationVisibilityActor {
    return {
      ...actor,
      roles: actor.roles.map((role) => this.normalizeRole(role))
    };
  }

  private canSeeAll(actor: NotificationVisibilityActor): boolean {
    const roles = actor.roles.map((role) => this.normalizeRole(role));
    return roles.includes('SUPER_ADMIN') || actor.permissions.includes('notifications:manage');
  }

  private buildVisibilityWhere(actor: NotificationVisibilityActor): Prisma.NotificationWhereInput {
    if (this.canSeeAll(actor)) {
      return {};
    }

    const roles = actor.roles.map((role) => this.normalizeRole(role));
    const roleFilters = roles.length ? [{ recipientRole: { in: roles } }] : [];

    return {
      OR: [
        { userId: actor.sub },
        { recipientRole: null },
        ...roleFilters
      ]
    };
  }

  private buildFilteredWhere(
    actor: NotificationVisibilityActor,
    query: ListNotificationsQueryDto
  ): Prisma.NotificationWhereInput {
    const filters: Prisma.NotificationWhereInput[] = [this.buildVisibilityWhere(actor)];

    if (query.type) filters.push({ type: { contains: query.type, mode: 'insensitive' } });
    if (query.module) filters.push({ module: { contains: query.module, mode: 'insensitive' } });
    if (query.category) filters.push({ category: { contains: query.category, mode: 'insensitive' } });
    if (query.priority) filters.push({ priority: query.priority });
    if (query.severity) filters.push({ severity: query.severity });
    if (query.status) filters.push({ state: query.status });
    if (query.recipientUserId) filters.push({ userId: query.recipientUserId });
    if (query.recipientRole) filters.push({ recipientRole: { contains: query.recipientRole, mode: 'insensitive' } });
    if (query.relatedEntity) filters.push({ relatedEntity: { contains: query.relatedEntity, mode: 'insensitive' } });
    if (query.relatedEntityId) filters.push({ relatedEntityId: { contains: query.relatedEntityId, mode: 'insensitive' } });
    if (query.unreadOnly) filters.push({ state: { in: ['UNREAD', 'ACTION_PENDING'] } });
    if (query.criticalOnly) filters.push({ severity: 'CRITICAL' });
    if (query.actionPendingOnly) filters.push({ state: 'ACTION_PENDING' });

    if (query.search) {
      filters.push({
        OR: [
          { title: { contains: query.search, mode: 'insensitive' } },
          { message: { contains: query.search, mode: 'insensitive' } },
          { type: { contains: query.search, mode: 'insensitive' } },
          { module: { contains: query.search, mode: 'insensitive' } },
          { category: { contains: query.search, mode: 'insensitive' } },
          { relatedEntity: { contains: query.search, mode: 'insensitive' } },
          { relatedEntityId: { contains: query.search, mode: 'insensitive' } }
        ]
      });
    }

    const createdAt: Prisma.DateTimeFilter = {};
    if (query.startDate) createdAt.gte = new Date(query.startDate);
    if (query.endDate) createdAt.lte = new Date(query.endDate);
    if (Object.keys(createdAt).length) filters.push({ createdAt });

    return filters.length === 1 ? filters[0] : { AND: filters };
  }

  private buildOrderBy(sort?: string): Prisma.NotificationOrderByWithRelationInput {
    if (!sort) {
      return { createdAt: 'desc' };
    }

    const [field, direction] = sort.split(':');
    const allowedFields = new Set([
      'createdAt',
      'updatedAt',
      'priority',
      'severity',
      'state',
      'type',
      'module',
      'category'
    ]);

    const safeField = allowedFields.has(field) ? field : 'createdAt';
    const safeDirection: Prisma.SortOrder = direction === 'asc' ? 'asc' : 'desc';

    return { [safeField]: safeDirection } as Prisma.NotificationOrderByWithRelationInput;
  }

  private toNullableJson(value: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull {
    if (value === undefined || value === null) {
      return Prisma.DbNull;
    }

    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }

  private mapNotification(notification: Notification): NotificationView {
    return {
      id: notification.id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      category: (notification.category as NotificationSourceCategory | null) ?? null,
      module: notification.module,
      priority: notification.priority,
      severity: notification.severity,
      status: notification.state,
      deliveryStatus: notification.status,
      recipientUserId: notification.userId,
      recipientRole: notification.recipientRole,
      relatedEntity: notification.relatedEntity,
      relatedEntityId: notification.relatedEntityId,
      actionUrl: notification.actionUrl,
      metadata: notification.metadata as Prisma.JsonValue | null,
      payload: notification.payload as Prisma.JsonValue | null,
      readAt: notification.readAt,
      archivedAt: notification.archivedAt,
      resolvedAt: notification.resolvedAt,
      expiresAt: notification.expiresAt,
      actionRequired: notification.actionRequired,
      createdAt: notification.createdAt,
      updatedAt: notification.updatedAt,
      sentAt: notification.sentAt,
      createdById: notification.createdById
    };
  }

  private async recordEvent(
    notificationId: string,
    eventType: string,
    userId?: string,
    metadata?: Record<string, unknown>
  ): Promise<void> {
    await this.prisma.notificationEvent.create({
      data: {
        notificationId,
        eventType,
        userId,
        metadata: this.toNullableJson(metadata)
      }
    });
  }

  private async syncAutomatedNotifications(): Promise<void> {
    const now = Date.now();
    if (now - this.lastSyncAt < 30_000) {
      return;
    }

    this.lastSyncAt = now;

    await Promise.all([
      this.syncServiceOrderNotifications(),
      this.syncInvoiceNotifications(),
      this.syncAssetNotifications(),
      this.syncSupplierNotifications()
    ]);
  }

  private async safeSyncAutomatedNotifications(): Promise<void> {
    try {
      await this.syncAutomatedNotifications();
    } catch (error) {
      this.logger.warn(
        { error, context: 'notifications-sync' },
        'Falha ao sincronizar notificacoes automaticas; seguindo com os dados existentes'
      );
    }
  }

  private async syncServiceOrderNotifications(): Promise<void> {
    const now = new Date();
    const soon = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    const serviceOrders = await this.prisma.serviceOrder.findMany({
      where: {
        deletedAt: null,
        status: { notIn: ['COMPLETED', 'CANCELED'] },
        slaDueAt: { not: null }
      },
      select: {
        id: true,
        orderNumber: true,
        title: true,
        status: true,
        priority: true,
        slaDueAt: true,
        assignedTechnicianId: true,
        createdById: true
      }
    });

    for (const so of serviceOrders) {
      const dueAt = so.slaDueAt ?? null;
      if (!dueAt) {
        continue;
      }

      if (dueAt <= now) {
        await this.upsertAlert({
          dedupeKey: `service-order:sla-overdue:${so.id}`,
          title: `SLA vencido na OS #${so.orderNumber}`,
          message: `A OS #${so.orderNumber} continua aberta e o SLA ja venceu.`,
          type: 'SLA_OVERDUE',
          category: 'SLA',
          module: 'service-orders',
          priority: 'CRITICAL',
          severity: NotificationSeverity.CRITICAL,
          recipientUserId: so.assignedTechnicianId ?? so.createdById ?? null,
          recipientRole: so.assignedTechnicianId ? null : 'SUPER_ADMIN',
          relatedEntity: 'service_order',
          relatedEntityId: so.id,
          actionUrl: `/service-orders/${so.id}`,
          metadata: {
            orderNumber: so.orderNumber,
            status: so.status,
            slaDueAt: dueAt.toISOString()
          },
          actionRequired: true
        });
        continue;
      }

      if (dueAt <= soon) {
        await this.upsertAlert({
          dedupeKey: `service-order:sla-warning:${so.id}`,
          title: `OS #${so.orderNumber} perto do vencimento do SLA`,
          message: `A OS #${so.orderNumber} vence em breve e ainda requer acompanhamento.`,
          type: 'SLA_WARNING',
          category: 'SLA',
          module: 'service-orders',
          priority: 'HIGH',
          severity: NotificationSeverity.ALERT,
          recipientUserId: so.assignedTechnicianId ?? so.createdById ?? null,
          recipientRole: so.assignedTechnicianId ? null : 'SUPERVISOR',
          relatedEntity: 'service_order',
          relatedEntityId: so.id,
          actionUrl: `/service-orders/${so.id}`,
          metadata: {
            orderNumber: so.orderNumber,
            status: so.status,
            slaDueAt: dueAt.toISOString()
          },
          actionRequired: true
        });
      }
    }
  }

  private async syncInvoiceNotifications(): Promise<void> {
    const now = new Date();
    const soon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    const invoices = await this.prisma.invoice.findMany({
      where: {
        status: { not: 'CANCELED' },
        dueDate: { not: null }
      },
      select: {
        id: true,
        invoiceNumber: true,
        series: true,
        status: true,
        dueDate: true,
        clientId: true,
        createdById: true,
        issuedById: true
      }
    });

    for (const invoice of invoices) {
      const dueDate = invoice.dueDate ?? null;
      if (!dueDate) continue;

      const recipientUserId = invoice.createdById ?? invoice.issuedById ?? null;
      const recipientRole = recipientUserId ? null : 'OPERATIONS_MANAGER';

      if (dueDate <= now) {
        await this.upsertAlert({
          dedupeKey: `invoice:overdue:${invoice.id}`,
          title: `Nota fiscal vencida ${invoice.series}-${invoice.invoiceNumber}`,
          message: `A nota fiscal ${invoice.series}-${invoice.invoiceNumber} esta vencida.`,
          type: 'INVOICE_OVERDUE',
          category: 'FINANCIAL',
          module: 'invoices',
          priority: 'HIGH',
          severity: NotificationSeverity.ALERT,
          recipientUserId,
          recipientRole,
          relatedEntity: 'invoice',
          relatedEntityId: invoice.id,
          actionUrl: `/invoices/${invoice.id}`,
          metadata: { invoiceNumber: invoice.invoiceNumber, dueDate: dueDate.toISOString() },
          actionRequired: true
        });
        continue;
      }

      if (dueDate <= soon) {
        await this.upsertAlert({
          dedupeKey: `invoice:due-soon:${invoice.id}`,
          title: `Nota fiscal vencendo ${invoice.series}-${invoice.invoiceNumber}`,
          message: `A nota fiscal ${invoice.series}-${invoice.invoiceNumber} vence em breve.`,
          type: 'INVOICE_DUE_SOON',
          category: 'FINANCIAL',
          module: 'invoices',
          priority: 'MEDIUM',
          severity: NotificationSeverity.ATTENTION,
          recipientUserId,
          recipientRole,
          relatedEntity: 'invoice',
          relatedEntityId: invoice.id,
          actionUrl: `/invoices/${invoice.id}`,
          metadata: { invoiceNumber: invoice.invoiceNumber, dueDate: dueDate.toISOString() },
          actionRequired: true
        });
      }
    }
  }

  private async syncAssetNotifications(): Promise<void> {
    const now = new Date();
    const soon = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const assets = await this.prisma.asset.findMany({
      where: {
        deletedAt: null,
        active: true,
        nextPreventiveAt: { not: null }
      },
      select: {
        id: true,
        code: true,
        name: true,
        status: true,
        nextPreventiveAt: true,
        assignedTechnicianId: true
      }
    });

    for (const asset of assets) {
      const dueAt = asset.nextPreventiveAt ?? null;
      if (!dueAt) continue;

      if (dueAt <= now) {
        await this.upsertAlert({
          dedupeKey: `asset:maintenance-overdue:${asset.id}`,
          title: `Manutencao vencida do ativo ${asset.code}`,
          message: `O ativo ${asset.code} precisa de manutencao imediata.`,
          type: 'ASSET_MAINTENANCE_OVERDUE',
          category: 'MAINTENANCE',
          module: 'assets',
          priority: 'CRITICAL',
          severity: NotificationSeverity.CRITICAL,
          recipientUserId: asset.assignedTechnicianId ?? null,
          recipientRole: asset.assignedTechnicianId ? null : 'OPERATIONS_MANAGER',
          relatedEntity: 'asset',
          relatedEntityId: asset.id,
          actionUrl: `/assets/${asset.id}`,
          metadata: { code: asset.code, status: asset.status, nextPreventiveAt: dueAt.toISOString() },
          actionRequired: true
        });
        continue;
      }

      if (dueAt <= soon) {
        await this.upsertAlert({
          dedupeKey: `asset:maintenance-due-soon:${asset.id}`,
          title: `Manutencao programada do ativo ${asset.code}`,
          message: `O ativo ${asset.code} possui manutencao prevista nos proximos dias.`,
          type: 'ASSET_MAINTENANCE_DUE_SOON',
          category: 'MAINTENANCE',
          module: 'assets',
          priority: 'HIGH',
          severity: NotificationSeverity.ALERT,
          recipientUserId: asset.assignedTechnicianId ?? null,
          recipientRole: asset.assignedTechnicianId ? null : 'OPERATIONS_MANAGER',
          relatedEntity: 'asset',
          relatedEntityId: asset.id,
          actionUrl: `/assets/${asset.id}`,
          metadata: { code: asset.code, status: asset.status, nextPreventiveAt: dueAt.toISOString() },
          actionRequired: true
        });
      }
    }
  }

  private async syncSupplierNotifications(): Promise<void> {
    const now = new Date();
    const soon = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

    const suppliers = await this.prisma.supplier.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        name: true,
        status: true,
        active: true,
        responsibleInternalId: true,
        contracts: {
          where: { status: { in: ['ACTIVE', 'DRAFT', 'SUSPENDED'] } },
          select: { id: true, contractCode: true, endDate: true, status: true }
        },
        documents: {
          where: { status: { in: ['PENDING', 'EXPIRED', 'REJECTED'] } },
          select: { id: true, documentType: true, status: true, expiresAt: true }
        }
      }
    });

    for (const supplier of suppliers) {
      for (const contract of supplier.contracts) {
        if (!contract.endDate) {
          continue;
        }

        if (contract.endDate <= now) {
          await this.upsertAlert({
            dedupeKey: `supplier:contract-expired:${contract.id}`,
            title: `Contrato vencido do fornecedor ${supplier.name}`,
            message: `O contrato ${contract.contractCode} do fornecedor ${supplier.name} esta vencido.`,
            type: 'SUPPLIER_CONTRACT_EXPIRED',
            category: 'CONTRACT',
            module: 'suppliers',
            priority: 'HIGH',
            severity: NotificationSeverity.ALERT,
            recipientUserId: supplier.responsibleInternalId ?? null,
            recipientRole: supplier.responsibleInternalId ? null : 'OPERATIONS_MANAGER',
            relatedEntity: 'supplier_contract',
            relatedEntityId: contract.id,
            actionUrl: `/suppliers/${supplier.id}`,
            metadata: { supplierId: supplier.id, contractCode: contract.contractCode, endDate: contract.endDate.toISOString() },
            actionRequired: true
          });
          continue;
        }

        if (contract.endDate <= soon) {
          await this.upsertAlert({
            dedupeKey: `supplier:contract-due-soon:${contract.id}`,
            title: `Contrato vencendo do fornecedor ${supplier.name}`,
            message: `O contrato ${contract.contractCode} do fornecedor ${supplier.name} vence em breve.`,
            type: 'SUPPLIER_CONTRACT_DUE_SOON',
            category: 'CONTRACT',
            module: 'suppliers',
            priority: 'MEDIUM',
            severity: NotificationSeverity.ATTENTION,
            recipientUserId: supplier.responsibleInternalId ?? null,
            recipientRole: supplier.responsibleInternalId ? null : 'OPERATIONS_MANAGER',
            relatedEntity: 'supplier_contract',
            relatedEntityId: contract.id,
            actionUrl: `/suppliers/${supplier.id}`,
            metadata: { supplierId: supplier.id, contractCode: contract.contractCode, endDate: contract.endDate.toISOString() },
            actionRequired: true
          });
        }
      }

      for (const document of supplier.documents) {
        await this.upsertAlert({
          dedupeKey: `supplier:document-pending:${document.id}`,
          title: `Documentacao pendente do fornecedor ${supplier.name}`,
          message: `O fornecedor ${supplier.name} possui documento ${document.documentType} pendente.`,
          type: 'SUPPLIER_DOCUMENT_PENDING',
          category: 'SUPPLIER',
          module: 'suppliers',
          priority: 'MEDIUM',
          severity: NotificationSeverity.ATTENTION,
          recipientUserId: supplier.responsibleInternalId ?? null,
          recipientRole: supplier.responsibleInternalId ? null : 'OPERATIONS_MANAGER',
          relatedEntity: 'supplier_document',
          relatedEntityId: document.id,
          actionUrl: `/suppliers/${supplier.id}`,
          metadata: { supplierId: supplier.id, documentType: document.documentType, status: document.status },
          actionRequired: true
        });
      }
    }
  }

  private async upsertAlert(input: CreateNotificationInput & { dedupeKey: string }): Promise<void> {
    const existing = await this.prisma.notification.findFirst({
      where: { dedupeKey: input.dedupeKey }
    });

    const resolvedState =
      existing?.state === NotificationState.RESOLVED || existing?.state === NotificationState.EXPIRED
        ? input.state ?? NotificationState.UNREAD
        : existing?.state ?? input.state ?? NotificationState.UNREAD;

    const data = {
      userId: input.recipientUserId ?? null,
      recipientRole: input.recipientRole ?? null,
      type: input.type,
      category: input.category ?? null,
      module: input.module ?? null,
      channel: NotificationChannel.IN_APP,
      status: 'PENDING',
      state: resolvedState,
      priority: input.priority ?? Priority.MEDIUM,
      severity: input.severity ?? NotificationSeverity.INFO,
      title: input.title,
      message: input.message,
      relatedEntity: input.relatedEntity ?? null,
      relatedEntityId: input.relatedEntityId ?? null,
      actionUrl: input.actionUrl ?? null,
      payload: this.toNullableJson(input.payload ?? input.metadata),
      metadata: this.toNullableJson(input.metadata ?? input.payload),
      dedupeKey: input.dedupeKey,
      actionRequired: input.actionRequired ?? false,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      createdById: input.createdById ?? null
    } satisfies Prisma.NotificationUncheckedCreateInput;

    const notification = existing
      ? await this.prisma.notification.update({
          where: { id: existing.id },
          data: {
            ...data,
            readAt:
              resolvedState === NotificationState.READ
                ? existing.readAt ?? new Date()
                : existing.readAt,
            archivedAt:
              resolvedState === NotificationState.ARCHIVED
                ? existing.archivedAt ?? new Date()
                : existing.archivedAt,
            resolvedAt:
              resolvedState === NotificationState.RESOLVED
                ? existing.resolvedAt ?? new Date()
                : existing.resolvedAt
          }
        })
      : await this.prisma.notification.create({ data });

    if (!existing) {
      await this.recordEvent(notification.id, 'CREATED', input.createdById ?? undefined, {
        category: input.category,
        module: input.module,
        severity: input.severity,
        priority: input.priority,
        dedupeKey: input.dedupeKey
      });
    }

    if (
      input.severity === NotificationSeverity.CRITICAL ||
      input.category === 'SECURITY' ||
      input.category === 'GOVERNANCE'
    ) {
      await this.auditService.register({
        actorId: input.createdById ?? undefined,
        action: 'NOTIFICATION_CRITICAL_CREATED',
        actionType: 'CREATE',
        module: input.module ?? 'notifications',
        entityName: 'Notification',
        entityId: notification.id,
        description: input.title,
        resource: 'notification',
        resourceId: notification.id,
        severity: 'ERROR',
        status: 'SUCCESS',
        metadata: {
          category: input.category,
          severity: input.severity,
          recipientUserId: input.recipientUserId,
          recipientRole: input.recipientRole
        }
      });
    }
  }

  private async findVisibleNotification(actor: NotificationVisibilityActor, id: string): Promise<Notification> {
    const notification = await this.prisma.notification.findFirst({
      where: {
        id,
        ...this.buildVisibilityWhere(actor)
      }
    });

    if (!notification) {
      await this.auditService.register({
        actorId: actor.sub,
        userName: actor.fullName,
        userEmail: actor.email,
        action: 'NOTIFICATION_ACCESS_DENIED',
        actionType: 'SECURITY',
        module: 'notifications',
        resource: 'notification',
        resourceId: id,
        status: 'DENIED',
        severity: 'ERROR',
        reason: 'Notification nao visivel para o usuario autenticado',
        metadata: { notificationId: id }
      });
      throw new NotFoundException('Notificacao nao encontrada');
    }

    return notification;
  }

  async listForUser(
    actor: NotificationVisibilityActor,
    query: ListNotificationsQueryDto
  ): Promise<{
    items: NotificationView[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    await this.safeSyncAutomatedNotifications();

    const visibleActor = this.normalizeActor(actor);
    const where = this.buildFilteredWhere(visibleActor, query);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: this.buildOrderBy(query.sort),
        include: { createdBy: { select: { id: true, fullName: true, email: true } } }
      }),
      this.prisma.notification.count({ where })
    ]);

    return {
      items: items.map((notification) => this.mapNotification(notification)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  }

  async getById(actor: NotificationVisibilityActor, id: string): Promise<NotificationView> {
    await this.safeSyncAutomatedNotifications();
    const visibleActor = this.normalizeActor(actor);
    const notification = await this.findVisibleNotification(visibleActor, id);
    return this.mapNotification(notification);
  }

  async getUnreadCount(actor: NotificationVisibilityActor, query?: ListNotificationsQueryDto): Promise<{ unreadCount: number }> {
    await this.safeSyncAutomatedNotifications();
    const visibleActor = this.normalizeActor(actor);
    const where = this.buildFilteredWhere(visibleActor, { ...({} as ListNotificationsQueryDto), ...(query ?? {}) });

    const unreadCount = await this.prisma.notification.count({
      where: {
        AND: [where, { state: { in: ['UNREAD', 'ACTION_PENDING'] } }]
      }
    });

    return { unreadCount };
  }

  async getSummary(
    actor: NotificationVisibilityActor,
    query: ListNotificationsQueryDto = {} as ListNotificationsQueryDto
  ): Promise<Record<string, unknown>> {
    await this.safeSyncAutomatedNotifications();
    const visibleActor = this.normalizeActor(actor);
    const where = this.buildFilteredWhere(visibleActor, query);
    const now = new Date();
    const past24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [total, unread, critical, slaAlerts, operational, financial, fiscal, securityGovernance, maintenance, contracts, last24h, serviceInProgress] =
      await this.prisma.$transaction([
        this.prisma.notification.count({ where }),
        this.prisma.notification.count({ where: { AND: [where, { state: { in: ['UNREAD', 'ACTION_PENDING'] } }] } }),
        this.prisma.notification.count({ where: { AND: [where, { severity: 'CRITICAL' }] } }),
        this.prisma.notification.count({ where: { AND: [where, { category: 'SLA' }] } }),
        this.prisma.notification.count({ where: { AND: [where, { category: 'OPERATIONAL' }] } }),
        this.prisma.notification.count({ where: { AND: [where, { category: 'FINANCIAL' }] } }),
        this.prisma.notification.count({ where: { AND: [where, { category: 'FISCAL' }] } }),
        this.prisma.notification.count({
          where: { AND: [where, { OR: [{ category: 'SECURITY' }, { category: 'GOVERNANCE' }] }] }
        }),
        this.prisma.notification.count({ where: { AND: [where, { category: 'MAINTENANCE' }] } }),
        this.prisma.notification.count({ where: { AND: [where, { category: 'CONTRACT' }] } }),
        this.prisma.notification.count({ where: { AND: [where, { createdAt: { gte: past24h } }] } }),
        this.prisma.notification.count({
          where: {
            AND: [
              where,
              {
                OR: [
                  { type: { contains: 'SERVICE_ORDER', mode: 'insensitive' } },
                  { category: 'SERVICE' },
                  { category: 'SERVICE_ORDER' }
                ]
              }
            ]
          }
        })
      ]);

    const filteredTotal = await this.prisma.notification.count({ where });

    return {
      total,
      unread,
      critical,
      slaAlerts,
      operational,
      financial,
      fiscal,
      securityGovernance,
      maintenance,
      contracts,
      last24h,
      serviceInProgress,
      filteredTotal
    };
  }

  async exportCsv(
    actor: NotificationVisibilityActor,
    query: ListNotificationsQueryDto = {} as ListNotificationsQueryDto
  ): Promise<string> {
    await this.safeSyncAutomatedNotifications();
    const visibleActor = this.normalizeActor(actor);
    const where = this.buildFilteredWhere(visibleActor, query);

    const notifications = await this.prisma.notification.findMany({
      where,
      orderBy: this.buildOrderBy(query.sort)
    });

    const header = [
      'id',
      'createdAt',
      'title',
      'message',
      'type',
      'category',
      'module',
      'priority',
      'severity',
      'status',
      'recipientUserId',
      'recipientRole',
      'relatedEntity',
      'relatedEntityId',
      'actionUrl'
    ];

    const escape = (value: unknown): string => {
      if (value === null || value === undefined) return '';
      const text = String(value).replace(/"/g, '""');
      return `"${text}"`;
    };

    const rows = notifications.map((item) =>
      [
        item.id,
        item.createdAt.toISOString(),
        item.title,
        item.message,
        item.type,
        item.category ?? '',
        item.module ?? '',
        item.priority,
        item.severity,
        item.state,
        item.userId ?? '',
        item.recipientRole ?? '',
        item.relatedEntity ?? '',
        item.relatedEntityId ?? '',
        item.actionUrl ?? ''
      ]
        .map(escape)
        .join(',')
    );

    return [header.join(','), ...rows].join('\n');
  }

  async markAsRead(actor: NotificationVisibilityActor, notificationId: string): Promise<void> {
    const visibleActor = this.normalizeActor(actor);
    const notification = await this.findVisibleNotification(visibleActor, notificationId);

    await this.prisma.notification.update({
      where: { id: notification.id },
      data: {
        state: NotificationState.READ,
        readAt: notification.readAt ?? new Date()
      }
    });

    await this.recordEvent(notification.id, 'READ', actor.sub, { by: actor.email });
  }

  async markAsUnread(actor: NotificationVisibilityActor, notificationId: string): Promise<void> {
    const visibleActor = this.normalizeActor(actor);
    const notification = await this.findVisibleNotification(visibleActor, notificationId);

    await this.prisma.notification.update({
      where: { id: notification.id },
      data: {
        state: NotificationState.UNREAD,
        readAt: null
      }
    });

    await this.recordEvent(notification.id, 'MARKED_UNREAD', actor.sub, { by: actor.email });
  }

  async markAllAsRead(actor: NotificationVisibilityActor): Promise<{ updated: number }> {
    const visibleActor = this.normalizeActor(actor);
    const where = this.buildVisibilityWhere(visibleActor);

    const result = await this.prisma.notification.updateMany({
      where: {
        AND: [where, { state: { in: ['UNREAD', 'ACTION_PENDING'] } }]
      },
      data: {
        state: NotificationState.READ,
        readAt: new Date()
      }
    });

    return { updated: result.count };
  }

  async archive(actor: NotificationVisibilityActor, notificationId: string): Promise<void> {
    const visibleActor = this.normalizeActor(actor);
    const notification = await this.findVisibleNotification(visibleActor, notificationId);

    if (notification.severity === NotificationSeverity.CRITICAL && !this.canSeeAll(visibleActor)) {
      throw new ForbiddenException('Notificacoes criticas nao podem ser arquivadas por este usuario');
    }

    await this.prisma.notification.update({
      where: { id: notification.id },
      data: {
        state: NotificationState.ARCHIVED,
        archivedAt: new Date()
      }
    });

    await this.recordEvent(notification.id, 'ARCHIVED', actor.sub, { by: actor.email });
  }

  async getPreferences(actor: NotificationVisibilityActor): Promise<Record<string, unknown>> {
    const preferences = await this.prisma.notificationPreference.findMany({
      where: { userId: actor.sub },
      orderBy: [{ module: 'asc' }, { type: 'asc' }]
    });

    return {
      userId: actor.sub,
      preferences: preferences.length
        ? preferences
        : this.getDefaultPreferences().map((pref) => ({
            id: null,
            userId: actor.sub,
            ...pref,
            enabled: true,
            receiveInApp: true,
            receiveEmail: false,
            receiveCriticalOnly: false
          }))
    };
  }

  async updatePreferences(
    actor: NotificationVisibilityActor,
    dto: UpdateNotificationPreferencesDto
  ): Promise<Record<string, unknown>> {
    const operations = dto.preferences.map((preference) =>
      this.prisma.notificationPreference.upsert({
        where: {
          userId_module_type: {
            userId: actor.sub,
            module: preference.module,
            type: preference.type
          }
        },
        create: {
          userId: actor.sub,
          module: preference.module,
          type: preference.type,
          enabled: preference.enabled ?? true,
          receiveInApp: preference.receiveInApp ?? true,
          receiveEmail: preference.receiveEmail ?? false,
          receiveCriticalOnly: preference.receiveCriticalOnly ?? false
        },
        update: {
          enabled: preference.enabled ?? true,
          receiveInApp: preference.receiveInApp ?? true,
          receiveEmail: preference.receiveEmail ?? false,
          receiveCriticalOnly: preference.receiveCriticalOnly ?? false
        }
      })
    );

    const saved = await this.prisma.$transaction(operations);

    await this.auditService.register({
      actorId: actor.sub,
      userName: actor.fullName,
      userEmail: actor.email,
      action: 'NOTIFICATION_PREFERENCES_UPDATED',
      actionType: 'UPDATE',
      module: 'notifications',
      resource: 'notification_preferences',
      status: 'SUCCESS',
      severity: 'INFO',
      metadata: { total: saved.length }
    });

    return { preferences: saved };
  }

  async createNotification(input: CreateNotificationInput): Promise<NotificationView> {
    const notification = await this.prisma.notification.create({
      data: {
        userId: input.recipientUserId ?? null,
        recipientRole: input.recipientRole ?? null,
        type: input.type,
        category: input.category ?? null,
        module: input.module ?? null,
        channel: NotificationChannel.IN_APP,
        status: 'PENDING',
        state: input.state ?? NotificationState.UNREAD,
        priority: input.priority ?? Priority.MEDIUM,
        severity: input.severity ?? NotificationSeverity.INFO,
        title: input.title,
        message: input.message,
        relatedEntity: input.relatedEntity ?? null,
        relatedEntityId: input.relatedEntityId ?? null,
        actionUrl: input.actionUrl ?? null,
        payload: this.toNullableJson(input.payload ?? input.metadata),
        metadata: this.toNullableJson(input.metadata ?? input.payload),
        actionRequired: input.actionRequired ?? false,
        dedupeKey: input.dedupeKey ?? null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        createdById: input.createdById ?? null
      }
    });

    await this.recordEvent(notification.id, 'CREATED', input.createdById ?? undefined, {
      category: input.category,
      module: input.module,
      severity: input.severity,
      priority: input.priority
    });

    if (
      input.severity === NotificationSeverity.CRITICAL ||
      input.category === 'SECURITY' ||
      input.category === 'GOVERNANCE'
    ) {
      await this.auditService.register({
        actorId: input.createdById ?? undefined,
        action: 'NOTIFICATION_CRITICAL_CREATED',
        actionType: 'CREATE',
        module: input.module ?? 'notifications',
        entityName: 'Notification',
        entityId: notification.id,
        description: input.title,
        resource: 'notification',
        resourceId: notification.id,
        status: 'SUCCESS',
        severity: 'ERROR',
        metadata: {
          category: input.category,
          severity: input.severity,
          recipientUserId: input.recipientUserId,
          recipientRole: input.recipientRole
        }
      });
    }

    return this.mapNotification(notification);
  }

  async createInternalNotification(input: {
    userId?: string | null;
    title: string;
    message: string;
    type: string;
    module?: string;
    category?: NotificationSourceCategory;
    priority?: Priority;
    severity?: NotificationSeverity;
    recipientRole?: string | null;
    relatedEntity?: string | null;
    relatedEntityId?: string | null;
    actionUrl?: string | null;
    payload?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
    actionRequired?: boolean;
    dedupeKey?: string | null;
  }): Promise<NotificationView> {
    return this.createNotification({
      recipientUserId: input.userId ?? null,
      recipientRole: input.recipientRole ?? null,
      title: input.title,
      message: input.message,
      type: input.type,
      module: input.module,
      category: input.category,
      priority: input.priority,
      severity: input.severity,
      relatedEntity: input.relatedEntity,
      relatedEntityId: input.relatedEntityId,
      actionUrl: input.actionUrl,
      payload: input.payload,
      metadata: input.metadata,
      actionRequired: input.actionRequired,
      dedupeKey: input.dedupeKey
    });
  }

  async sendWhatsAppNotification(input: {
    userId?: string;
    phone: string;
    message: string;
    type: string;
    module?: string;
    category?: NotificationSourceCategory;
    payload?: Record<string, unknown>;
  }): Promise<void> {
    const notification = await this.prisma.notification.create({
      data: {
        userId: input.userId ?? null,
        type: input.type,
        category: input.category ?? 'SERVICE',
        module: input.module ?? 'service-orders',
        channel: NotificationChannel.WHATSAPP,
        status: 'PENDING',
        state: NotificationState.UNREAD,
        priority: Priority.MEDIUM,
        severity: NotificationSeverity.INFO,
        title: input.type,
        message: input.message,
        payload: this.toNullableJson(this.buildChannelPayload(input.payload, { phone: input.phone })),
        metadata: this.toNullableJson(this.buildChannelPayload(input.payload, { phone: input.phone })),
        actionRequired: false
      }
    });

    const sent = await this.dispatchWhatsApp(input.phone, input.message);

    await this.prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: sent ? 'SENT' : 'FAILED',
        sentAt: sent ? new Date() : null
      }
    });
  }

  async sendSmsNotification(input: {
    userId?: string;
    phone: string;
    message: string;
    type: string;
    module?: string;
    category?: NotificationSourceCategory;
    payload?: Record<string, unknown>;
  }): Promise<void> {
    const notification = await this.prisma.notification.create({
      data: {
        userId: input.userId ?? null,
        type: input.type,
        category: input.category ?? 'SERVICE',
        module: input.module ?? 'service-orders',
        channel: NotificationChannel.SMS,
        status: 'PENDING',
        state: NotificationState.UNREAD,
        priority: Priority.MEDIUM,
        severity: NotificationSeverity.INFO,
        title: input.type,
        message: input.message,
        payload: this.toNullableJson(this.buildChannelPayload(input.payload, { phone: input.phone })),
        metadata: this.toNullableJson(this.buildChannelPayload(input.payload, { phone: input.phone })),
        actionRequired: false
      }
    });

    const sent = await this.dispatchSms(input.phone, input.message);

    await this.prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: sent ? 'SENT' : 'FAILED',
        sentAt: sent ? new Date() : null
      }
    });
  }

  async notifyServiceOrderEvent(
    event: keyof typeof MESSAGE_TEMPLATES,
    params: Record<string, string>,
    phone: string,
    userId?: string
  ): Promise<void> {
    const templateFn = MESSAGE_TEMPLATES[event];
    if (!templateFn) {
      this.logger.warn(`Template de notificacao nao encontrado: ${event}`);
      return;
    }

    const message = (templateFn as (p: Record<string, string>) => string)(params);
    await this.sendWhatsAppNotification({
      userId,
      phone,
      message,
      type: event,
      category: 'SERVICE',
      module: 'service-orders',
      payload: params
    });
  }

  async resolveDedupeKey(dedupeKey: string, resolvedById?: string): Promise<void> {
    const existing = await this.prisma.notification.findFirst({ where: { dedupeKey } });
    if (!existing) {
      return;
    }

    if (existing.state === NotificationState.RESOLVED) {
      return;
    }

    await this.prisma.notification.update({
      where: { id: existing.id },
      data: {
        state: NotificationState.RESOLVED,
        resolvedAt: new Date()
      }
    });

    await this.recordEvent(existing.id, 'RESOLVED', resolvedById, { dedupeKey });
  }

  private async dispatchWhatsApp(phone: string, message: string): Promise<boolean> {
    const apiUrl = process.env.WHATSAPP_API_URL;
    const token = process.env.WHATSAPP_API_TOKEN;
    if (!apiUrl || !token) {
      this.logger.warn(`WhatsApp nao configurado. Mensagem para ${phone}: ${message.slice(0, 50)}...`);
      return false;
    }

    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ to: phone, type: 'text', text: { body: message } })
      });
      return res.ok;
    } catch (error) {
      this.logger.error(`Falha ao enviar WhatsApp para ${phone}: ${(error as Error).message}`);
      return false;
    }
  }

  private async dispatchSms(phone: string, message: string): Promise<boolean> {
    const apiUrl = process.env.SMS_API_URL;
    const token = process.env.SMS_API_TOKEN;
    if (!apiUrl || !token) {
      this.logger.warn(`SMS nao configurado. Mensagem para ${phone}: ${message.slice(0, 50)}...`);
      return false;
    }

    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ to: phone, message })
      });
      return res.ok;
    } catch (error) {
      this.logger.error(`Falha ao enviar SMS para ${phone}: ${(error as Error).message}`);
      return false;
    }
  }

  private buildChannelPayload(
    payload: Record<string, unknown> | undefined,
    extra: Record<string, unknown>
  ): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify({ ...(payload ?? {}), ...extra })) as Prisma.InputJsonValue;
  }

  private getDefaultPreferences(): Array<{
    module: string;
    type: string;
  }> {
    return [
      { module: 'service-orders', type: 'SLA' },
      { module: 'service-orders', type: 'OPERATIONAL' },
      { module: 'invoices', type: 'FINANCIAL' },
      { module: 'assets', type: 'MAINTENANCE' },
      { module: 'suppliers', type: 'CONTRACT' },
      { module: 'suppliers', type: 'SUPPLIER' },
      { module: 'itsm', type: 'ITSM' },
      { module: 'audit', type: 'GOVERNANCE' },
      { module: 'system', type: 'SYSTEM' }
    ];
  }
}
