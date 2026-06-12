import { createHash, randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import { dirname, resolve, sep } from 'path';

import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException
} from '@nestjs/common';
import { AttachmentCategory, GeoLocationSource, Prisma, Priority, ServiceOrderStatus } from '@prisma/client';

import { REPOSITORY_TOKENS } from '../../../../common/constants/injection-tokens';
import { getUploadsRoot } from '../../../../common/utils/uploads-root';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../audit/application/services/audit.service';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import { NotificationsService } from '../../../notifications/application/services/notifications.service';
import { WebhooksService } from '../../../webhooks/application/services/webhooks.service';
import type {
  ServiceOrderView,
  ServiceOrdersRepository
} from '../../domain/repositories/service-orders.repository';
import { ServiceOrderStatusPolicy } from '../../domain/services/service-order-status-policy.service';
import { CalendarSchedulesQueryDto } from '../dto/calendar-schedules-query.dto';
import { CreateServiceOrderDto } from '../dto/create-service-order.dto';
import { FieldCheckDto } from '../dto/field-check.dto';
import { ListServiceOrdersQueryDto } from '../dto/list-service-orders-query.dto';
import { ScheduleServiceOrderDto } from '../dto/schedule-service-order.dto';
import {
  CreateServiceOrderClassificationRuleDto,
  CreateServiceOrderTemplateDto,
  CreateWorkflowTransitionDto,
  ListDynamicFieldSchemaQueryDto,
  ListServiceOrderClassificationRuleQueryDto,
  ListServiceOrderTemplateQueryDto,
  ListWorkflowTransitionQueryDto,
  UpsertDynamicFieldSchemaDto
} from '../dto/service-order-config.dto';
import { TransitionServiceOrderStatusDto } from '../dto/transition-service-order-status.dto';
import { UpdateServiceOrderDto } from '../dto/update-service-order.dto';
import { TransitionServiceOrderStatusUseCase } from '../use-cases/transition-service-order-status.use-case';

interface ChecklistTemplate {
  items?: Array<{ key: string; description: string; required?: boolean }>;
}

interface ClassificationResult {
  matchedRuleId?: string;
  priority: Priority;
  category?: string;
  subcategory?: string;
  reason: string;
}

interface AttachmentPayload {
  fileName: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  checksum?: string;
  category?: AttachmentCategory;
}

const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
  'video/mp4'
]);
const MAX_ATTACHMENT_SIZE_BYTES = 50 * 1024 * 1024;
const MAX_ATTACHMENTS_TOTAL_SIZE_BYTES = 200 * 1024 * 1024;
const UPLOADS_ROOT = getUploadsRoot();

@Injectable()
export class ServiceOrdersService {
  private readonly logger = new Logger(ServiceOrdersService.name);

  constructor(
    @Inject(REPOSITORY_TOKENS.SERVICE_ORDERS_REPOSITORY)
    private readonly serviceOrdersRepository: ServiceOrdersRepository,
    private readonly transitionStatusUseCase: TransitionServiceOrderStatusUseCase,
    private readonly statusPolicy: ServiceOrderStatusPolicy,
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly notificationsService: NotificationsService,
    private readonly webhooksService: WebhooksService
  ) {}

  async create(dto: CreateServiceOrderDto, actor: JwtUserPayload): Promise<ServiceOrderView> {
    const template = dto.templateId
      ? await this.prisma.serviceOrderTemplate.findFirst({
          where: {
            id: dto.templateId,
            active: true
          }
        })
      : null;

    const resolvedServiceTypeId = dto.serviceTypeId ?? template?.serviceTypeId;
    if (!resolvedServiceTypeId) {
      throw new BadRequestException('Tipo de servico obrigatorio');
    }

    const [client, serviceType] = await Promise.all([
      this.prisma.client.findFirst({ where: { id: dto.clientId, deletedAt: null } }),
      this.prisma.serviceType.findUnique({
        where: { id: resolvedServiceTypeId },
        include: { defaultSla: true }
      })
    ]);

    if (!client) {
      throw new NotFoundException('Cliente nao encontrado');
    }

    if (!serviceType || !serviceType.active) {
      throw new NotFoundException('Tipo de servico nao encontrado/ativo');
    }

    if (template && template.serviceTypeId !== resolvedServiceTypeId) {
      throw new BadRequestException('Template informado nao pertence ao tipo de servico');
    }

    const parentOrder = dto.parentServiceOrderId
      ? await this.prisma.serviceOrder.findFirst({
          where: { id: dto.parentServiceOrderId, deletedAt: null }
        })
      : null;
    if (dto.parentServiceOrderId && !parentOrder) {
      throw new NotFoundException('OS pai nao encontrada');
    }
    if (parentOrder && ['COMPLETED', 'CANCELED'].includes(parentOrder.status)) {
      throw new BadRequestException('Nao e permitido criar OS filha para OS pai encerrada/cancelada');
    }

    const mergedDynamicFields: Record<string, unknown> = {
      ...(((template?.defaultDynamicData ?? {}) as Record<string, unknown>) || {}),
      ...(dto.dynamicFields ?? {})
    };
    await this.validateDynamicFields(resolvedServiceTypeId, mergedDynamicFields);

    this.validateAttachments(dto.attachments);

    const linkedAsset = dto.linkedAssetId
      ? await this.prisma.asset.findFirst({
          where: { id: dto.linkedAssetId, deletedAt: null, active: true }
        })
      : null;
    if (dto.linkedAssetId && !linkedAsset) {
      throw new NotFoundException('Ativo informado nao encontrado/ativo');
    }
    if (linkedAsset?.clientId && linkedAsset.clientId !== dto.clientId) {
      throw new BadRequestException(
        'Ativo informado pertence a outro cliente e nao pode ser vinculado a esta OS'
      );
    }

    const inheritedLocationAddressId =
      !dto.locationAddressId && linkedAsset?.clientId
        ? await this.resolvePrimaryAddressId(linkedAsset.clientId)
        : undefined;

    const inheritedContractId = dto.contractId ?? linkedAsset?.contractId ?? undefined;
    const inheritedSlaId =
      dto.slaId ??
      (inheritedContractId
        ? (
            await this.prisma.contract.findUnique({
              where: { id: inheritedContractId },
              select: { slaId: true }
            })
          )?.slaId ??
          undefined
        : undefined);

    const selectedSlaId = inheritedSlaId ?? serviceType.defaultSlaId ?? undefined;
    const selectedSla = selectedSlaId
      ? await this.prisma.sLA.findUnique({ where: { id: selectedSlaId } })
      : null;

    const title = dto.title ?? template?.titleTemplate;
    const description = dto.description ?? template?.descriptionTemplate;
    if (!title || !description) {
      throw new BadRequestException(
        'Titulo e descricao sao obrigatorios (direto ou via template de OS)'
      );
    }

    const classification = await this.classifyServiceOrder({
      serviceTypeId: resolvedServiceTypeId,
      roles: actor.roles,
      searchableText: `${title} ${description} ${JSON.stringify(mergedDynamicFields)}`
    });

    const autoAssignment = await this.resolveAutoAssignment(
      serviceType,
      dto.assignedTeamId,
      dto.assignedTechnicianId
    );

    const openedAt = new Date();
    const status = dto.scheduledStartAt ? ServiceOrderStatus.SCHEDULED : ServiceOrderStatus.OPEN;
    const checklistTemplate = (serviceType.checklistTemplate ?? {}) as ChecklistTemplate;
    const checklistItems = (checklistTemplate.items ?? []).map((item) => ({
      itemKey: item.key,
      description: item.description,
      required: item.required ?? false
    }));

    const created = await this.serviceOrdersRepository.create({
      clientId: dto.clientId,
      serviceTypeId: resolvedServiceTypeId,
      contractId: inheritedContractId,
      slaId: selectedSlaId,
      assignedTeamId: dto.assignedTeamId ?? autoAssignment.teamId,
      assignedTechnicianId: dto.assignedTechnicianId ?? autoAssignment.technicianId,
      locationAddressId: dto.locationAddressId ?? inheritedLocationAddressId,
      title,
      description,
      priority:
        dto.priority ??
        template?.defaultPriority ??
        classification.priority ??
        serviceType.defaultPriority ??
        Priority.MEDIUM,
      estimatedValue: dto.estimatedValue,
      status,
      openedAt,
      scheduledStartAt: dto.scheduledStartAt ? new Date(dto.scheduledStartAt) : undefined,
      scheduledEndAt: dto.scheduledEndAt ? new Date(dto.scheduledEndAt) : undefined,
      windowStart: dto.windowStart ? new Date(dto.windowStart) : undefined,
      windowEnd: dto.windowEnd ? new Date(dto.windowEnd) : undefined,
      internalNotes: dto.internalNotes,
      customerNotes: dto.customerNotes,
      slaDueAt: selectedSla ? new Date(openedAt.getTime() + selectedSla.resolutionTimeMinutes * 60000) : undefined,
      createdById: actor.sub,
      checklistItems
    });

    await this.persistServiceOrderContext(created.id, {
      actorId: actor.sub,
      parentServiceOrderId: dto.parentServiceOrderId,
      linkedAsset,
      geolocation: dto.geolocation,
      dynamicFields: mergedDynamicFields,
      attachments: dto.attachments,
      classification
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SERVICE_ORDER_CREATED',
      actionType: 'CREATE',
      module: 'service-orders',
      entityName: 'ServiceOrder',
      entityId: created.id,
      description: `Criação da OS ${created.orderNumber}`,
      resource: 'service_order',
      resourceId: created.id,
      status: 'SUCCESS',
      after: {
        orderNumber: created.orderNumber,
        status: created.status,
        priority: created.priority,
        matchedClassificationRuleId: classification.matchedRuleId
      }
    });

    if (created.assignedTechnicianId) {
      await this.notificationsService.createInternalNotification({
        userId: created.assignedTechnicianId,
        type: 'SERVICE_ORDER_ASSIGNED',
        module: 'service-orders',
        category: 'SERVICE_ORDER',
        priority: created.priority,
        severity: created.priority === 'CRITICAL' ? 'CRITICAL' : 'INFO',
        relatedEntity: 'service_order',
        relatedEntityId: created.id,
        actionUrl: `/service-orders/${created.id}`,
        title: `Nova OS #${created.orderNumber} atribuida`,
        message: `A ordem ${created.orderNumber} foi atribuida para sua execucao.`,
        payload: {
          serviceOrderId: created.id,
          status: created.status
        }
      });
    }

    await this.webhooksService.publishEvent('os.created', {
      serviceOrderId: created.id,
      orderNumber: created.orderNumber,
      clientId: created.clientId,
      status: created.status,
      priority: created.priority,
      assignedTechnicianId: created.assignedTechnicianId,
      assignedTeamId: created.assignedTeamId,
      openedAt: created.openedAt.toISOString()
    });

    return created;
  }

  async findAll(query: ListServiceOrdersQueryDto): Promise<{
    items: ServiceOrderView[];
    meta: { page: number; limit: number; total: number; totalPages: number };
    summary: {
      total: number;
      open: number;
      inProgress: number;
      completed: number;
      canceled: number;
      estimatedValueTotal: number;
      costValueTotal: number;
      activeRentals: number;
      transportInProgress: number;
    };
  }> {
    const filters = {
      page: query.page,
      limit: query.limit,
      search: query.search,
      sort: query.sort,
      status: query.status,
      priority: query.priority,
      clientId: query.clientId,
      serviceTypeId: query.serviceTypeId,
      assignedTeamId: query.assignedTeamId,
      assignedTechnicianId: query.assignedTechnicianId,
      city: query.city,
      state: query.state,
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
      slaBreached: query.slaBreached
    };

    const [result, summary] = await Promise.all([
      this.serviceOrdersRepository.findMany(filters),
      this.buildServiceOrderSummary(filters)
    ]);

    return {
      items: result.items,
      meta: {
        page: query.page,
        limit: query.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / query.limit)
      },
      summary
    };
  }

  async findById(id: string): Promise<ServiceOrderView> {
    const serviceOrder = await this.serviceOrdersRepository.findById(id);
    if (!serviceOrder) {
      throw new NotFoundException('Ordem de servico nao encontrada');
    }

    const dynamicFields = await this.prisma.serviceOrderDynamicFieldValue.findMany({
      where: { serviceOrderId: id },
      orderBy: { fieldKey: 'asc' }
    });

    return {
      ...serviceOrder,
      dynamicFields: dynamicFields.map((item) => ({
        fieldKey: item.fieldKey,
        value: item.value
      }))
    };
  }

  async findContextById(id: string): Promise<Record<string, unknown>> {
    const serviceOrder = await this.serviceOrdersRepository.findById(id);
    if (!serviceOrder) {
      throw new NotFoundException('Ordem de servico nao encontrada');
    }

    const [classification, dynamicValues, geolocation, parentLink, childLinks, assetLinks] =
      await Promise.all([
        this.prisma.serviceOrderClassificationResult.findUnique({
          where: { serviceOrderId: id }
        }),
        this.prisma.serviceOrderDynamicFieldValue.findMany({
          where: { serviceOrderId: id }
        }),
        this.prisma.serviceOrderGeoLocation.findUnique({
          where: { serviceOrderId: id }
        }),
        this.prisma.serviceOrderHierarchy.findFirst({
          where: { childServiceOrderId: id }
        }),
        this.prisma.serviceOrderHierarchy.findMany({
          where: { parentServiceOrderId: id }
        }),
        this.prisma.serviceOrderAssetLink.findMany({
          where: { serviceOrderId: id },
          include: {
            asset: true
          }
        })
      ]);

    const childIds = childLinks.map((item) => item.childServiceOrderId);
    const children = childIds.length
      ? await this.prisma.serviceOrder.findMany({
          where: { id: { in: childIds } },
          select: {
            id: true,
            orderNumber: true,
            title: true,
            status: true
          }
        })
      : [];

    return {
      serviceOrder,
      classification,
      dynamicFields: dynamicValues,
      geolocation,
      hierarchy: {
        parentServiceOrderId: parentLink?.parentServiceOrderId ?? null,
        children
      },
      assets: assetLinks
    };
  }

  async update(id: string, dto: UpdateServiceOrderDto, actor: JwtUserPayload): Promise<ServiceOrderView> {
    const current = await this.serviceOrdersRepository.findById(id);
    if (!current) {
      throw new NotFoundException('Ordem de servico nao encontrada');
    }

    const [client, serviceType] = await Promise.all([
      dto.clientId
        ? this.prisma.client.findFirst({ where: { id: dto.clientId, deletedAt: null } })
        : Promise.resolve(null),
      dto.serviceTypeId
        ? this.prisma.serviceType.findUnique({
            where: { id: dto.serviceTypeId },
            include: { defaultSla: true }
          })
        : Promise.resolve(null)
    ]);

    if (dto.clientId && !client) {
      throw new NotFoundException('Cliente nao encontrado');
    }
    if (dto.serviceTypeId && (!serviceType || !serviceType.active)) {
      throw new NotFoundException('Tipo de servico nao encontrado/ativo');
    }

    const updated = await this.serviceOrdersRepository.update(id, {
      clientId: dto.clientId,
      serviceTypeId: dto.serviceTypeId,
      assignedTeamId: dto.assignedTeamId,
      assignedTechnicianId: dto.assignedTechnicianId,
      locationAddressId: dto.locationAddressId,
      title: dto.title,
      description: dto.description,
      priority: dto.priority,
      estimatedValue: dto.estimatedValue,
      scheduledStartAt: dto.scheduledStartAt ? new Date(dto.scheduledStartAt) : undefined,
      scheduledEndAt: dto.scheduledEndAt ? new Date(dto.scheduledEndAt) : undefined,
      windowStart: dto.windowStart ? new Date(dto.windowStart) : undefined,
      windowEnd: dto.windowEnd ? new Date(dto.windowEnd) : undefined,
      internalNotes: dto.internalNotes,
      customerNotes: dto.customerNotes,
      updatedById: actor.sub
    });

    if (dto.dynamicFields) {
      await this.replaceDynamicFields(id, dto.dynamicFields);
    }

    if (dto.attachments?.length) {
      await this.appendAttachments(id, actor.sub, dto.attachments);
    }

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SERVICE_ORDER_UPDATED',
      actionType: 'UPDATE',
      module: 'service-orders',
      entityName: 'ServiceOrder',
      entityId: id,
      description: `Atualização da OS ${current.orderNumber}`,
      resource: 'service_order',
      resourceId: id,
      before: {
        status: current.status,
        priority: current.priority,
        title: current.title,
        description: current.description,
        assignedTechnicianId: current.assignedTechnicianId,
        assignedTeamId: current.assignedTeamId
      },
      after: {
        status: updated.status,
        priority: updated.priority,
        title: updated.title,
        description: updated.description,
        assignedTechnicianId: updated.assignedTechnicianId,
        assignedTeamId: updated.assignedTeamId
      },
      changedFields: ['status', 'priority', 'title', 'description', 'assignedTechnicianId', 'assignedTeamId', 'scheduledStartAt', 'scheduledEndAt', 'windowStart', 'windowEnd']
    });

    if (dto.dynamicFields || dto.attachments?.length) {
      return this.findById(id);
    }

    return updated;
  }

  async duplicate(id: string, actor: JwtUserPayload): Promise<ServiceOrderView> {
    const current = await this.findById(id);
    const dynamicFields = current.dynamicFields.reduce<Record<string, unknown>>((acc, item) => {
      acc[item.fieldKey] = item.value;
      return acc;
    }, {});

    return this.create(
      {
        clientId: current.clientId,
        serviceTypeId: current.serviceTypeId,
        contractId: current.contractId ?? undefined,
        slaId: current.slaId ?? undefined,
        assignedTeamId: current.assignedTeamId ?? undefined,
        assignedTechnicianId: current.assignedTechnicianId ?? undefined,
        locationAddressId: current.locationAddressId ?? undefined,
        title: `${current.title} - Copia`,
        description: current.description,
        priority: current.priority,
        estimatedValue: current.estimatedValue ? Number(current.estimatedValue) : undefined,
        internalNotes: current.internalNotes ?? undefined,
        customerNotes: current.customerNotes ?? undefined,
        attachments: current.attachments.map((attachment) => ({
          fileName: attachment.fileName,
          originalFileName: attachment.originalFileName,
          mimeType: attachment.mimeType,
          sizeBytes: attachment.sizeBytes,
          storagePath: attachment.storagePath,
          checksum: attachment.checksum ?? undefined,
          category: attachment.category as AttachmentCategory
        })),
        dynamicFields,
        scheduledStartAt: undefined,
        scheduledEndAt: undefined,
        windowStart: undefined,
        windowEnd: undefined
      },
      actor
    );
  }

  async transitionStatus(
    id: string,
    dto: TransitionServiceOrderStatusDto,
    actor: JwtUserPayload
  ): Promise<ServiceOrderView> {
    const transitioned = (await this.transitionStatusUseCase.execute({
      serviceOrderId: id,
      toStatus: dto.toStatus,
      reason: dto.reason,
      changedById: actor.sub,
      metadata: {
        source: 'manual_transition'
      }
    })) as ServiceOrderView;

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SERVICE_ORDER_STATUS_TRANSITION',
      actionType: 'UPDATE',
      module: 'service-orders',
      entityName: 'ServiceOrder',
      entityId: id,
      description: `Transição de status da OS ${transitioned.orderNumber} para ${dto.toStatus}`,
      resource: 'service_order',
      resourceId: id,
      status: 'SUCCESS',
      after: {
        toStatus: dto.toStatus,
        reason: dto.reason,
        currentStatus: transitioned.status
      }
    });

    if (transitioned.assignedTechnicianId) {
      await this.notificationsService.createInternalNotification({
        userId: transitioned.assignedTechnicianId,
        type: 'SERVICE_ORDER_STATUS_UPDATED',
        module: 'service-orders',
        category: 'SERVICE_ORDER',
        priority: transitioned.priority,
        severity: transitioned.status === 'CANCELED' ? 'ALERT' : 'INFO',
        relatedEntity: 'service_order',
        relatedEntityId: transitioned.id,
        actionUrl: `/service-orders/${transitioned.id}`,
        title: `OS #${transitioned.orderNumber} atualizada`,
        message: `Status alterado para ${transitioned.status}.`,
        payload: {
          serviceOrderId: transitioned.id,
          status: transitioned.status
        }
      });
    }

    // MÓDULO 4.1 - Notificações automáticas por WhatsApp nos eventos de OS
    await this.dispatchWhatsAppStatusNotification(transitioned, dto.toStatus);

    await this.webhooksService.publishEvent('os.status_changed', {
      serviceOrderId: transitioned.id,
      orderNumber: transitioned.orderNumber,
      status: transitioned.status,
      changedById: actor.sub
    });

    return transitioned;
  }

  async schedule(
    id: string,
    dto: ScheduleServiceOrderDto,
    actor: JwtUserPayload
  ): Promise<{ message: string }> {
    const serviceOrder = await this.serviceOrdersRepository.findById(id);
    if (!serviceOrder) {
      throw new NotFoundException('Ordem de servico nao encontrada');
    }

    if (serviceOrder.status !== ServiceOrderStatus.SCHEDULED) {
      this.statusPolicy.ensureTransition(serviceOrder.status, ServiceOrderStatus.SCHEDULED);
    }

    await this.serviceOrdersRepository.createSchedule({
      serviceOrderId: id,
      teamId: dto.teamId ?? undefined,
      technicianId: dto.technicianId ?? undefined,
      scheduledStart: new Date(dto.scheduledStart),
      scheduledEnd: new Date(dto.scheduledEnd),
      windowStart: dto.windowStart ? new Date(dto.windowStart) : undefined,
      windowEnd: dto.windowEnd ? new Date(dto.windowEnd) : undefined,
      notes: dto.notes,
      rescheduledFromId: dto.rescheduledFromId
    });

    if (serviceOrder.status !== ServiceOrderStatus.SCHEDULED) {
      await this.transitionStatusUseCase.execute({
        serviceOrderId: id,
        toStatus: ServiceOrderStatus.SCHEDULED,
        reason: 'Agendamento/reagendamento operacional',
        changedById: actor.sub,
        metadata: {
          source: 'schedule_operation'
        }
      });
    }

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SERVICE_ORDER_SCHEDULED',
      actionType: 'UPDATE',
      module: 'service-orders',
      entityName: 'ServiceOrder',
      entityId: id,
      description: `Agendamento da OS ${serviceOrder.orderNumber}`,
      resource: 'service_order',
      resourceId: id,
      status: 'SUCCESS',
      metadata: {
        scheduledStart: dto.scheduledStart,
        scheduledEnd: dto.scheduledEnd,
        teamId: dto.teamId,
        technicianId: dto.technicianId
      }
    });

    if (dto.technicianId) {
      await this.notificationsService.createInternalNotification({
        userId: dto.technicianId,
        type: 'SERVICE_ORDER_SCHEDULED',
        module: 'service-orders',
        category: 'OPERATIONAL',
        priority: 'MEDIUM',
        severity: 'INFO',
        relatedEntity: 'service_order',
        relatedEntityId: id,
        actionUrl: `/service-orders/${id}`,
        title: 'Novo agendamento atribuido',
        message: `OS ${id} agendada para ${dto.scheduledStart}.`,
        payload: {
          serviceOrderId: id,
          scheduledStart: dto.scheduledStart,
          scheduledEnd: dto.scheduledEnd
        }
      });
    }

    await this.webhooksService.publishEvent('os.scheduled', {
      serviceOrderId: id,
      scheduledStart: dto.scheduledStart,
      scheduledEnd: dto.scheduledEnd,
      technicianId: dto.technicianId,
      teamId: dto.teamId
    });

    return { message: 'Agendamento registrado com sucesso' };
  }

  async uploadAttachment(
    file: { originalname: string; mimetype: string; size: number; buffer: Buffer },
    actorId: string,
    category?: AttachmentCategory
  ): Promise<AttachmentPayload & { downloadUrl: string }> {
    if (!file) {
      throw new BadRequestException('Arquivo nao informado');
    }

    this.validateAttachments([
      {
        fileName: file.originalname,
        originalFileName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storagePath: file.originalname,
        category
      }
    ]);

    const checksum = createHash('sha256').update(file.buffer).digest('hex');
    const storagePath = await this.writeUploadedFile(file);

    return {
      fileName: file.originalname,
      originalFileName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      storagePath,
      checksum,
      category: category ?? AttachmentCategory.DOCUMENT,
      downloadUrl: this.buildAttachmentDownloadUrl(storagePath)
    };
  }

  async deleteUploadedAttachment(storagePath: string): Promise<void> {
    const absolutePath = this.resolveUploadPath(storagePath);

    try {
      await fs.unlink(absolutePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  }

  async findCalendar(query: CalendarSchedulesQueryDto): Promise<{
    items: unknown[];
    total: number;
  }> {
    const where: Prisma.ScheduleWhereInput = {
      ...(query.technicianId ? { technicianId: query.technicianId } : {}),
      ...(query.teamId ? { teamId: query.teamId } : {}),
      ...(query.status ? { serviceOrder: { status: query.status } } : {}),
      ...(query.startDate || query.endDate
        ? {
            AND: [
              ...(query.startDate ? [{ scheduledEnd: { gte: new Date(query.startDate) } }] : []),
              ...(query.endDate ? [{ scheduledStart: { lte: new Date(query.endDate) } }] : [])
            ]
          }
        : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.schedule.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { scheduledStart: 'asc' },
        include: {
          serviceOrder: {
            select: {
              id: true,
              orderNumber: true,
              title: true,
              status: true,
              client: {
                select: {
                  id: true,
                  name: true
                }
              }
            }
          },
          technician: {
            select: {
              id: true,
              fullName: true
            }
          },
          team: {
            select: {
              id: true,
              name: true
            }
          }
        }
      }),
      this.prisma.schedule.count({ where })
    ]);

    return { items, total };
  }

  async registerCheckIn(
    id: string,
    dto: FieldCheckDto,
    actor: JwtUserPayload
  ): Promise<{ message: string }> {
    await this.ensureServiceOrderExists(id);
    await this.serviceOrdersRepository.registerCheckIn(id, dto.at ? new Date(dto.at) : new Date());

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SERVICE_ORDER_CHECKIN',
      resource: 'service_order',
      resourceId: id,
      metadata: {
        at: dto.at ?? new Date().toISOString()
      }
    });

    await this.webhooksService.publishEvent('os.attendance_started', {
      serviceOrderId: id,
      technicianId: actor.sub,
      timestamp: dto.at ?? new Date().toISOString()
    });

    return { message: 'Check-in registrado com sucesso' };
  }

  async registerCheckOut(
    id: string,
    dto: FieldCheckDto,
    actor: JwtUserPayload
  ): Promise<{ message: string }> {
    await this.ensureServiceOrderExists(id);
    await this.serviceOrdersRepository.registerCheckOut(id, dto.at ? new Date(dto.at) : new Date());

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SERVICE_ORDER_CHECKOUT',
      resource: 'service_order',
      resourceId: id,
      metadata: {
        at: dto.at ?? new Date().toISOString()
      }
    });

    await this.webhooksService.publishEvent('os.finished', {
      serviceOrderId: id,
      technicianId: actor.sub,
      timestamp: dto.at ?? new Date().toISOString()
    });

    return { message: 'Check-out registrado com sucesso' };
  }

  async createTemplate(
    dto: CreateServiceOrderTemplateDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const serviceType = await this.prisma.serviceType.findUnique({
      where: { id: dto.serviceTypeId },
      select: { id: true, active: true }
    });
    if (!serviceType || !serviceType.active) {
      throw new NotFoundException('Tipo de servico nao encontrado/ativo');
    }

    const created = await this.prisma.serviceOrderTemplate.create({
      data: {
        name: dto.name,
        serviceTypeId: dto.serviceTypeId,
        titleTemplate: dto.titleTemplate,
        descriptionTemplate: dto.descriptionTemplate,
        defaultPriority: dto.defaultPriority,
        defaultDynamicData: dto.defaultDynamicData as Prisma.InputJsonValue | undefined,
        active: dto.active,
        createdById: actor.sub
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SERVICE_ORDER_TEMPLATE_CREATED',
      resource: 'service_order_template',
      resourceId: created.id
    });

    return created;
  }

  async listTemplates(query: ListServiceOrderTemplateQueryDto): Promise<Record<string, unknown>[]> {
    return this.prisma.serviceOrderTemplate.findMany({
      where: {
        ...(query.serviceTypeId ? { serviceTypeId: query.serviceTypeId } : {}),
        ...(typeof query.active === 'boolean' ? { active: query.active } : {})
      },
      orderBy: [{ active: 'desc' }, { createdAt: 'desc' }]
    });
  }

  async createClassificationRule(
    dto: CreateServiceOrderClassificationRuleDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    if (dto.serviceTypeId) {
      const serviceType = await this.prisma.serviceType.findUnique({
        where: { id: dto.serviceTypeId },
        select: { id: true }
      });
      if (!serviceType) {
        throw new NotFoundException('Tipo de servico nao encontrado');
      }
    }

    const created = await this.prisma.serviceOrderClassificationRule.create({
      data: {
        name: dto.name,
        serviceTypeId: dto.serviceTypeId,
        requesterRole: dto.requesterRole,
        keywordPattern: dto.keywordPattern,
        priority: dto.priority,
        category: dto.category,
        subcategory: dto.subcategory,
        score: dto.score,
        enabled: dto.enabled
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SERVICE_ORDER_CLASSIFICATION_RULE_CREATED',
      resource: 'service_order_classification_rule',
      resourceId: created.id
    });

    return created;
  }

  async listClassificationRules(
    query: ListServiceOrderClassificationRuleQueryDto
  ): Promise<Record<string, unknown>[]> {
    return this.prisma.serviceOrderClassificationRule.findMany({
      where: {
        ...(query.serviceTypeId ? { serviceTypeId: query.serviceTypeId } : {}),
        ...(typeof query.enabled === 'boolean' ? { enabled: query.enabled } : {})
      },
      orderBy: [{ enabled: 'desc' }, { updatedAt: 'desc' }]
    });
  }

  async createWorkflowTransition(
    dto: CreateWorkflowTransitionDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const created = await this.prisma.serviceOrderWorkflowTransition.create({
      data: {
        serviceTypeId: dto.serviceTypeId,
        fromStatus: dto.fromStatus,
        toStatus: dto.toStatus,
        actionLabel: dto.actionLabel,
        autoAssign: dto.autoAssign,
        startSlaTimer: dto.startSlaTimer,
        triageAlertMinutes: dto.triageAlertMinutes,
        active: dto.active
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SERVICE_ORDER_WORKFLOW_TRANSITION_CREATED',
      resource: 'service_order_workflow_transition',
      resourceId: created.id
    });

    return created;
  }

  async listWorkflowTransitions(query: ListWorkflowTransitionQueryDto): Promise<Record<string, unknown>[]> {
    return this.prisma.serviceOrderWorkflowTransition.findMany({
      where: {
        ...(query.serviceTypeId ? { serviceTypeId: query.serviceTypeId } : {}),
        ...(query.fromStatus ? { fromStatus: query.fromStatus } : {}),
        ...(typeof query.active === 'boolean' ? { active: query.active } : {})
      },
      orderBy: [{ serviceTypeId: 'desc' }, { createdAt: 'desc' }]
    });
  }

  async upsertDynamicFieldSchema(
    dto: UpsertDynamicFieldSchemaDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const serviceType = await this.prisma.serviceType.findUnique({
      where: { id: dto.serviceTypeId },
      select: { id: true }
    });
    if (!serviceType) {
      throw new NotFoundException('Tipo de servico nao encontrado');
    }

    const upserted = await this.prisma.serviceOrderDynamicFieldSchema.upsert({
      where: {
        serviceTypeId_fieldKey: {
          serviceTypeId: dto.serviceTypeId,
          fieldKey: dto.fieldKey
        }
      },
      update: {
        label: dto.label,
        fieldType: dto.fieldType,
        required: dto.required,
        options: dto.options as Prisma.InputJsonValue | undefined,
        validation: dto.validation as Prisma.InputJsonValue | undefined,
        active: dto.active
      },
      create: {
        serviceTypeId: dto.serviceTypeId,
        fieldKey: dto.fieldKey,
        label: dto.label,
        fieldType: dto.fieldType,
        required: dto.required,
        options: dto.options as Prisma.InputJsonValue | undefined,
        validation: dto.validation as Prisma.InputJsonValue | undefined,
        active: dto.active
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SERVICE_ORDER_DYNAMIC_FIELD_SCHEMA_UPSERTED',
      resource: 'service_order_dynamic_field_schema',
      resourceId: upserted.id
    });

    return upserted;
  }

  async listDynamicFieldSchemas(
    query: ListDynamicFieldSchemaQueryDto
  ): Promise<Record<string, unknown>[]> {
    return this.prisma.serviceOrderDynamicFieldSchema.findMany({
      where: {
        serviceTypeId: query.serviceTypeId,
        ...(typeof query.active === 'boolean' ? { active: query.active } : {})
      },
      orderBy: { fieldKey: 'asc' }
    });
  }

  async getWorkflowActions(
    currentStatus: ServiceOrderStatus,
    serviceTypeId?: string
  ): Promise<
    Array<{
      fromStatus: ServiceOrderStatus;
      toStatus: ServiceOrderStatus;
      actionLabel: string;
      autoAssign: boolean;
      startSlaTimer: boolean;
      triageAlertMinutes: number | null;
      source: 'CONFIGURED' | 'DEFAULT';
    }>
  > {
    const configured = await this.prisma.serviceOrderWorkflowTransition.findMany({
      where: {
        active: true,
        fromStatus: currentStatus,
        OR: [{ serviceTypeId: serviceTypeId ?? '' }, { serviceTypeId: null }]
      },
      orderBy: [{ serviceTypeId: 'desc' }, { createdAt: 'asc' }]
    });

    if (configured.length > 0) {
      return configured.map((item) => ({
        fromStatus: item.fromStatus,
        toStatus: item.toStatus,
        actionLabel: item.actionLabel,
        autoAssign: item.autoAssign,
        startSlaTimer: item.startSlaTimer,
        triageAlertMinutes: item.triageAlertMinutes,
        source: 'CONFIGURED'
      }));
    }

    return this.statusPolicy.getAllowedTransitions(currentStatus).map((toStatus) => ({
      fromStatus: currentStatus,
      toStatus,
      actionLabel: `TRANSITION_${currentStatus}_TO_${toStatus}`,
      autoAssign: false,
      startSlaTimer: false,
      triageAlertMinutes: null,
      source: 'DEFAULT'
    }));
  }

  async getAllowedTransitions(
    currentStatus: ServiceOrderStatus,
    serviceTypeId?: string
  ): Promise<ServiceOrderStatus[]> {
    const actions = await this.getWorkflowActions(currentStatus, serviceTypeId);
    return [...new Set(actions.map((item) => item.toStatus))];
  }

  private async ensureServiceOrderExists(id: string): Promise<void> {
    const serviceOrder = await this.serviceOrdersRepository.findById(id);
    if (!serviceOrder) {
      throw new NotFoundException('Ordem de servico nao encontrada');
    }
  }

  async getCatalog(): Promise<{
    categories: Array<{
      id: string;
      code: string;
      name: string;
      description: string | null;
    }>;
    serviceTypes: Array<{
      id: string;
      code: string;
      name: string;
      categoryId: string;
      categoryCode: string;
      categoryName: string;
      subcategory: string | null;
      defaultPriority: Priority;
      estimatedDurationMinutes: number;
      active: boolean;
    }>;
  }> {
    const [categories, serviceTypes] = await Promise.all([
      this.prisma.serviceCategory.findMany({
        orderBy: [{ name: 'asc' }],
        select: {
          id: true,
          code: true,
          name: true,
          description: true
        }
      }),
      this.prisma.serviceType.findMany({
        where: { active: true },
        orderBy: [{ category: { name: 'asc' } }, { name: 'asc' }],
        select: {
          id: true,
          code: true,
          name: true,
          categoryId: true,
          subcategory: true,
          defaultPriority: true,
          estimatedDurationMinutes: true,
          active: true,
          category: {
            select: {
              code: true,
              name: true
            }
          }
        }
      })
    ]);

    return {
      categories,
      serviceTypes: serviceTypes.map((item) => ({
        id: item.id,
        code: item.code,
        name: item.name,
        categoryId: item.categoryId,
        categoryCode: item.category.code,
        categoryName: item.category.name,
        subcategory: item.subcategory,
        defaultPriority: item.defaultPriority,
        estimatedDurationMinutes: item.estimatedDurationMinutes,
        active: item.active
      }))
    };
  }

  private async buildServiceOrderSummary(filters: {
    search?: string;
    sort?: string;
    status?: ServiceOrderStatus;
    priority?: Priority;
    clientId?: string;
    serviceTypeId?: string;
    assignedTeamId?: string;
    assignedTechnicianId?: string;
    city?: string;
    state?: string;
    startDate?: Date;
    endDate?: Date;
    slaBreached?: boolean;
  }): Promise<{
    total: number;
    open: number;
    inProgress: number;
    completed: number;
    canceled: number;
    estimatedValueTotal: number;
    costValueTotal: number;
    activeRentals: number;
    transportInProgress: number;
  }> {
    const where: Prisma.ServiceOrderWhereInput = {
      deletedAt: null,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.priority ? { priority: filters.priority } : {}),
      ...(filters.clientId ? { clientId: filters.clientId } : {}),
      ...(filters.serviceTypeId ? { serviceTypeId: filters.serviceTypeId } : {}),
      ...(filters.assignedTeamId ? { assignedTeamId: filters.assignedTeamId } : {}),
      ...(filters.assignedTechnicianId ? { assignedTechnicianId: filters.assignedTechnicianId } : {}),
      ...(filters.city || filters.state
        ? {
            locationAddress: {
              ...(filters.city ? { city: { contains: filters.city, mode: 'insensitive' } } : {}),
              ...(filters.state ? { state: { contains: filters.state, mode: 'insensitive' } } : {})
            }
          }
        : {}),
      ...(filters.startDate || filters.endDate
        ? {
            openedAt: {
              ...(filters.startDate ? { gte: filters.startDate } : {}),
              ...(filters.endDate ? { lte: filters.endDate } : {})
            }
          }
        : {}),
      ...(typeof filters.slaBreached === 'boolean' ? { slaBreached: filters.slaBreached } : {}),
      ...(filters.search
        ? {
            OR: [
              { title: { contains: filters.search, mode: 'insensitive' } },
              { description: { contains: filters.search, mode: 'insensitive' } },
              { client: { name: { contains: filters.search, mode: 'insensitive' } } }
            ]
          }
        : {})
    };

    const [total, open, inProgress, completed, canceled, sumResult, activeRentals, transportInProgress] =
      await this.prisma.$transaction([
        this.prisma.serviceOrder.count({ where }),
        this.prisma.serviceOrder.count({
          where: {
            ...where,
            status: {
              in: [ServiceOrderStatus.OPEN, ServiceOrderStatus.UNDER_ANALYSIS, ServiceOrderStatus.WAITING_APPROVAL]
            }
          }
        }),
        this.prisma.serviceOrder.count({
          where: {
            ...where,
            status: {
              in: [
                ServiceOrderStatus.SCHEDULED,
                ServiceOrderStatus.IN_TRANSIT,
                ServiceOrderStatus.IN_PROGRESS,
                ServiceOrderStatus.PAUSED,
                ServiceOrderStatus.WAITING_PARTS,
                ServiceOrderStatus.WAITING_CUSTOMER,
                ServiceOrderStatus.REOPENED
              ]
            }
          }
        }),
        this.prisma.serviceOrder.count({
          where: { ...where, status: ServiceOrderStatus.COMPLETED }
        }),
        this.prisma.serviceOrder.count({
          where: { ...where, status: ServiceOrderStatus.CANCELED }
        }),
        this.prisma.serviceOrder.aggregate({
          where,
          _sum: {
            estimatedValue: true,
            costValue: true
          }
        }),
        this.prisma.serviceOrder.count({
          where: {
            ...where,
            status: {
              notIn: [ServiceOrderStatus.COMPLETED, ServiceOrderStatus.CANCELED]
            },
            serviceType: {
              category: {
                name: {
                  contains: 'Loca',
                  mode: 'insensitive'
                }
              }
            }
          }
        }),
        this.prisma.serviceOrder.count({
          where: {
            ...where,
            status: {
              in: [ServiceOrderStatus.SCHEDULED, ServiceOrderStatus.IN_TRANSIT, ServiceOrderStatus.IN_PROGRESS]
            },
            serviceType: {
              category: {
                name: {
                  contains: 'Transport',
                  mode: 'insensitive'
                }
              }
            }
          }
        })
      ]);

    return {
      total,
      open,
      inProgress,
      completed,
      canceled,
      estimatedValueTotal: Number(sumResult._sum.estimatedValue ?? 0),
      costValueTotal: Number(sumResult._sum.costValue ?? 0),
      activeRentals,
      transportInProgress
    };
  }

  private async replaceDynamicFields(serviceOrderId: string, dynamicFields: Record<string, unknown>): Promise<void> {
    await this.prisma.serviceOrderDynamicFieldValue.deleteMany({
      where: { serviceOrderId }
    });

    const entries = Object.entries(dynamicFields).filter(([, value]) => value !== undefined && value !== null && value !== '');
    if (entries.length === 0) {
      return;
    }

    await this.prisma.serviceOrderDynamicFieldValue.createMany({
      data: entries.map(([fieldKey, value]) => ({
        serviceOrderId,
        fieldKey,
        value: value as Prisma.InputJsonValue
      }))
    });
  }

  private async resolvePrimaryAddressId(clientId: string): Promise<string | undefined> {
    const primaryAddress = await this.prisma.address.findFirst({
      where: {
        clientId
      },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
      select: { id: true }
    });

    return primaryAddress?.id;
  }

  private validateAttachments(attachments: CreateServiceOrderDto['attachments']): void {
    if (!attachments?.length) {
      return;
    }

    const totalBytes = attachments.reduce((sum, item) => {
      const normalizedMime = item.mimeType.trim().toLowerCase();
      if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(normalizedMime)) {
        throw new BadRequestException(`Tipo de anexo nao permitido: ${item.mimeType}`);
      }
      if (item.sizeBytes > MAX_ATTACHMENT_SIZE_BYTES) {
        throw new BadRequestException(
          `Arquivo ${item.originalFileName} excede o limite de 50MB por arquivo`
        );
      }
      return sum + item.sizeBytes;
    }, 0);

    if (totalBytes > MAX_ATTACHMENTS_TOTAL_SIZE_BYTES) {
      throw new BadRequestException('Tamanho total dos anexos excede 200MB por OS');
    }
  }

  private async validateDynamicFields(
    serviceTypeId: string,
    dynamicFields: Record<string, unknown>
  ): Promise<void> {
    const fieldSchemas = await this.prisma.serviceOrderDynamicFieldSchema.findMany({
      where: { serviceTypeId, active: true }
    });

    for (const schema of fieldSchemas) {
      const value = dynamicFields[schema.fieldKey];
      if (schema.required && (value === undefined || value === null || value === '')) {
        throw new BadRequestException(`Campo dinamico obrigatorio ausente: ${schema.label}`);
      }
      if (value !== undefined && value !== null) {
        this.validateDynamicFieldType(schema.fieldType, value, schema.label);
      }
    }
  }

  private validateDynamicFieldType(fieldType: string, value: unknown, label: string): void {
    const normalized = fieldType.trim().toLowerCase();
    if (normalized === 'text' || normalized === 'select') {
      if (typeof value !== 'string') {
        throw new BadRequestException(`Campo dinamico ${label} deve ser texto`);
      }
      return;
    }

    if (normalized === 'number') {
      if (typeof value !== 'number') {
        throw new BadRequestException(`Campo dinamico ${label} deve ser numero`);
      }
      return;
    }

    if (normalized === 'checkbox') {
      if (typeof value !== 'boolean') {
        throw new BadRequestException(`Campo dinamico ${label} deve ser booleano`);
      }
      return;
    }

    if (normalized === 'date') {
      const asDate = new Date(String(value));
      if (Number.isNaN(asDate.getTime())) {
        throw new BadRequestException(`Campo dinamico ${label} deve ser data valida`);
      }
      return;
    }

    if (normalized === 'geolocation') {
      if (typeof value !== 'object' || value === null) {
        throw new BadRequestException(`Campo dinamico ${label} deve ser objeto de geolocalizacao`);
      }
    }
  }

  private async classifyServiceOrder(input: {
    serviceTypeId: string;
    searchableText: string;
    roles: string[];
  }): Promise<ClassificationResult> {
    const roleFilters = input.roles.length
      ? [...input.roles.map((role) => ({ requesterRole: role })), { requesterRole: null }]
      : [{ requesterRole: null }];

    const rules = await this.prisma.serviceOrderClassificationRule.findMany({
      where: {
        enabled: true,
        AND: [
          {
            OR: [{ serviceTypeId: input.serviceTypeId }, { serviceTypeId: null }]
          },
          {
            OR: roleFilters
          }
        ]
      },
      orderBy: [{ score: 'desc' }, { createdAt: 'asc' }]
    });

    const normalizedText = input.searchableText.toLowerCase();
    let best:
      | (ClassificationResult & {
          internalScore: number;
        })
      | null = null;

    for (const rule of rules) {
      const keywords = rule.keywordPattern
        .split(',')
        .map((item) => item.trim().toLowerCase())
        .filter((item) => item.length > 0);
      if (keywords.length === 0) {
        continue;
      }

      const matches = keywords.filter((keyword) => normalizedText.includes(keyword)).length;
      if (matches === 0) {
        continue;
      }

      const internalScore = matches * rule.score;
      if (!best || internalScore > best.internalScore) {
        best = {
          matchedRuleId: rule.id,
          priority: rule.priority,
          category: rule.category ?? undefined,
          subcategory: rule.subcategory ?? undefined,
          reason: `Regra ${rule.name} aplicada (${matches}/${keywords.length} palavras-chave)`,
          internalScore
        };
      }
    }

    if (best) {
      return {
        matchedRuleId: best.matchedRuleId,
        priority: best.priority,
        category: best.category,
        subcategory: best.subcategory,
        reason: best.reason
      };
    }

    return {
      priority: Priority.MEDIUM,
      reason: 'Sem regra de classificação automática aplicável'
    };
  }

  private async resolveAutoAssignment(
    serviceType: { name: string; subcategory: string | null },
    assignedTeamId?: string,
    assignedTechnicianId?: string
  ): Promise<{ teamId?: string; technicianId?: string }> {
    if (assignedTeamId || assignedTechnicianId) {
      return {
        teamId: assignedTeamId,
        technicianId: assignedTechnicianId
      };
    }

    const specialtyHint = serviceType.subcategory ?? serviceType.name;
    const candidates = await this.prisma.teamMember.findMany({
      where: {
        active: true,
        team: {
          active: true
        },
        OR: [
          { specialty: { contains: specialtyHint, mode: 'insensitive' } },
          { specialty: null }
        ]
      },
      select: {
        teamId: true,
        userId: true
      }
    });

    if (!candidates.length) {
      return {};
    }

    const userIds = [...new Set(candidates.map((item) => item.userId))];
    const workload = await this.prisma.serviceOrder.groupBy({
      by: ['assignedTechnicianId'],
      where: {
        deletedAt: null,
        assignedTechnicianId: { in: userIds },
        status: { notIn: ['COMPLETED', 'CANCELED'] }
      },
      _count: {
        _all: true
      }
    });
    const workloadMap = new Map(
      workload
        .filter((item): item is typeof item & { assignedTechnicianId: string } =>
          Boolean(item.assignedTechnicianId)
        )
        .map((item) => [item.assignedTechnicianId, item._count._all])
    );

    const bestCandidate = [...candidates].sort((a, b) => {
      const aCount = workloadMap.get(a.userId) ?? 0;
      const bCount = workloadMap.get(b.userId) ?? 0;
      return aCount - bCount;
    })[0];

    return {
      teamId: bestCandidate.teamId,
      technicianId: bestCandidate.userId
    };
  }

  private async persistServiceOrderContext(
    serviceOrderId: string,
    input: {
      actorId: string;
      parentServiceOrderId?: string;
      linkedAsset: {
        id: string;
        location: string | null;
        contractId: string | null;
      } | null;
      geolocation?: CreateServiceOrderDto['geolocation'];
      dynamicFields: Record<string, unknown>;
      attachments?: CreateServiceOrderDto['attachments'];
      classification: ClassificationResult;
    }
  ): Promise<void> {
    await this.prisma.serviceOrderClassificationResult.create({
      data: {
        serviceOrderId,
        matchedRuleId: input.classification.matchedRuleId,
        priority: input.classification.priority,
        category: input.classification.category,
        subcategory: input.classification.subcategory,
        reason: input.classification.reason
      }
    });

    const dynamicFieldEntries = Object.entries(input.dynamicFields);
    if (dynamicFieldEntries.length > 0) {
      await this.prisma.serviceOrderDynamicFieldValue.createMany({
        data: dynamicFieldEntries.map(([fieldKey, value]) => ({
          serviceOrderId,
          fieldKey,
          value: value as Prisma.InputJsonValue
        }))
      });
    }

    if (input.geolocation) {
      await this.prisma.serviceOrderGeoLocation.create({
        data: {
          serviceOrderId,
          latitude: input.geolocation.latitude,
          longitude: input.geolocation.longitude,
          source: (input.geolocation.source ?? 'MANUAL') as GeoLocationSource
        }
      });
    }

    if (input.parentServiceOrderId) {
      await this.prisma.serviceOrderHierarchy.create({
        data: {
          parentServiceOrderId: input.parentServiceOrderId,
          childServiceOrderId: serviceOrderId
        }
      });
    }

    if (input.linkedAsset) {
      await this.prisma.serviceOrderAssetLink.create({
        data: {
          serviceOrderId,
          assetId: input.linkedAsset.id,
          inheritedLocation: input.linkedAsset.location ?? undefined,
          inheritedContractId: input.linkedAsset.contractId ?? undefined
        }
      });
    }

    if (input.attachments?.length) {
      await this.appendAttachments(serviceOrderId, input.actorId, input.attachments);
    }
  }

  private async appendAttachments(
    serviceOrderId: string,
    actorId: string,
    attachments?: AttachmentPayload[]
  ): Promise<void> {
    if (!attachments?.length) {
      return;
    }

    this.validateAttachments(attachments);

    await this.prisma.attachment.createMany({
      data: attachments.map((attachment) => ({
        serviceOrderId,
        uploaderId: actorId,
        fileName: attachment.fileName,
        originalFileName: attachment.originalFileName,
        mimeType: attachment.mimeType,
        sizeBytes: Math.floor(attachment.sizeBytes),
        storagePath: attachment.storagePath,
        checksum: attachment.checksum ?? null,
        category: attachment.category ?? AttachmentCategory.DOCUMENT
      }))
    });
  }

  private async writeUploadedFile(file: { originalname: string; mimetype: string; size: number; buffer: Buffer }): Promise<string> {
    const safeBaseName = file.originalname
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
    const storagePath = `service-orders/${randomUUID()}-${safeBaseName || 'attachment'}`;
    const absolutePath = this.resolveUploadPath(storagePath);

    await fs.mkdir(dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, file.buffer);

    return storagePath;
  }

  private resolveUploadPath(storagePath: string): string {
    const normalizedStoragePath = storagePath.replace(/^\/+/, '');
    const absolutePath = resolve(UPLOADS_ROOT, normalizedStoragePath);
    const root = resolve(UPLOADS_ROOT);
    const rootWithSeparator = `${root}${sep}`;

    if (absolutePath !== root && !absolutePath.startsWith(rootWithSeparator)) {
      throw new BadRequestException('Caminho de upload invalido');
    }

    return absolutePath;
  }

  private buildAttachmentDownloadUrl(storagePath: string): string {
    return `/uploads/${storagePath.replace(/^\/+/, '')}`;
  }

  /**
   * MÓDULO 4.1 - Disparar notificação WhatsApp automática baseada no status da OS
   * Templates: OS_ABERTA, EM_ANDAMENTO, CONCLUSAO, etc.
   */
  private async dispatchWhatsAppStatusNotification(
    so: ServiceOrderView,
    toStatus: ServiceOrderStatus
  ): Promise<void> {
    try {
      const client = await this.prisma.client.findUnique({
        where: { id: so.clientId },
        select: { name: true, phone: true, mobile: true }
      });

      const phone = client?.mobile ?? client?.phone;
      if (!phone) return;

      const BASE_URL = process.env.APP_BASE_URL ?? 'https://app.example.com';
      const trackingLink = `${BASE_URL}/portal/os/${so.id}`;

      const eventMap: Partial<Record<ServiceOrderStatus, { event: string; params: Record<string, string> }>> = {
        [ServiceOrderStatus.OPEN]: {
          event: 'OS_ABERTA',
          params: {
            cliente: client?.name ?? '',
            os: String(so.orderNumber),
            categoria: so.serviceTypeId ?? '',
            data: so.slaDueAt ? new Date(so.slaDueAt).toLocaleDateString('pt-BR') : 'a combinar',
            link: trackingLink
          }
        },
        [ServiceOrderStatus.IN_PROGRESS]: {
          event: 'EM_ANDAMENTO',
          params: {
            os: String(so.orderNumber),
            valor: '0,00'
          }
        },
        [ServiceOrderStatus.COMPLETED]: {
          event: 'CONCLUSAO',
          params: {
            os: String(so.orderNumber),
            tempo: so.completedAt && so.openedAt
              ? `${Math.round((new Date(so.completedAt).getTime() - new Date(so.openedAt).getTime()) / 60000)} min`
              : '-',
            valor: '0,00'
          }
        }
      };

      const entry = eventMap[toStatus];
      if (!entry) return;

      await this.notificationsService.notifyServiceOrderEvent(
        entry.event as Parameters<typeof this.notificationsService.notifyServiceOrderEvent>[0],
        entry.params,
        phone
      );
    } catch (error) {
      this.logger.error(
        `Falha ao enviar notificacao WhatsApp para OS ${so.orderNumber}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
}
