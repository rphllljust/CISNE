import { ServiceOrderStatus, type Priority } from '@prisma/client';

import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import type { NotificationsService } from '../../../notifications/application/services/notifications.service';
import type { WebhooksService } from '../../../webhooks/application/services/webhooks.service';
import type {
  ServiceOrderView,
  ServiceOrdersRepository
} from '../../domain/repositories/service-orders.repository';
import type { ServiceOrderStatusPolicy } from '../../domain/services/service-order-status-policy.service';
import type { TransitionServiceOrderStatusUseCase } from '../use-cases/transition-service-order-status.use-case';

import { ServiceOrdersService } from './service-orders.service';

function buildBaseOrder(overrides: Partial<ServiceOrderView> = {}): ServiceOrderView {
  return {
    id: 'so-1',
    orderNumber: 58,
    clientId: 'client-1',
    serviceTypeId: 'service-type-1',
    contractId: null,
    slaId: null,
    assignedTeamId: 'team-1',
    assignedTechnicianId: 'tech-1',
    locationAddressId: null,
    title: 'OS teste',
    description: 'Descricao suficiente para a ordem de servico',
    priority: 'HIGH' as Priority,
    estimatedValue: '1500.00',
    costValue: '1200.00',
    status: ServiceOrderStatus.OPEN,
    openedAt: new Date('2026-06-04T20:00:00.000Z'),
    scheduledStartAt: null,
    scheduledEndAt: null,
    startedAt: null,
    completedAt: null,
    canceledAt: null,
    windowStart: null,
    windowEnd: null,
    internalNotes: 'Notas internas',
    customerNotes: 'Notas do cliente',
    cancellationReason: null,
    slaDueAt: null,
    slaBreached: false,
    reopenedCount: 0,
    createdById: 'user-admin',
    updatedById: null,
    createdAt: new Date('2026-06-04T20:00:00.000Z'),
    updatedAt: new Date('2026-06-04T20:00:00.000Z'),
    client: {
      id: 'client-1',
      name: 'Cliente de Fluxo',
      taxId: '00000000000000',
      email: 'cliente@example.com',
      phone: '65999990000',
      mobile: null,
      contactName: 'Contato Cliente',
      city: 'Cuiaba',
      state: 'MT'
    },
    serviceType: {
      id: 'service-type-1',
      code: 'ST-1',
      name: 'Serviço Teste',
      categoryId: 'category-1',
      categoryCode: 'CAT',
      categoryName: 'Categoria',
      subcategory: 'Geral'
    },
    locationAddress: null,
    assignedTeam: {
      id: 'team-1',
      code: 'TEAM-1',
      name: 'Equipe Teste',
      region: 'Norte'
    },
    assignedTechnician: {
      id: 'tech-1',
      fullName: 'Tecnico Teste',
      email: 'tech@example.com',
      phone: '65988887777',
      jobTitle: 'Tecnico'
    },
    attachments: [],
    comments: [],
    dynamicFields: [],
    statusHistory: [],
    ...overrides
  };
}

describe('ServiceOrdersService integration flows', () => {
  const actor: JwtUserPayload = {
    sub: 'user-admin',
    email: 'admin@oms.local',
    fullName: 'Administrador OMS',
    status: 'ACTIVE',
    mustChangePassword: false,
    roles: ['SUPER_ADMIN'],
    permissions: ['service-orders:create', 'service-orders:update', 'service-orders:transition']
  };

  function buildSut() {
    const currentOrder = buildBaseOrder({
      attachments: [
        {
          id: 'att-1',
          fileName: 'contrato.pdf',
          originalFileName: 'contrato.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 1024,
          category: 'DOCUMENT',
          storagePath: 'service-orders/contrato.pdf',
          checksum: 'checksum-1',
          downloadUrl: '/uploads/service-orders/contrato.pdf',
          createdAt: new Date('2026-06-04T20:10:00.000Z')
        }
      ],
      dynamicFields: [
        { fieldKey: 'operationCity', value: 'Cuiaba' }
      ]
    });
    const createdOrder = buildBaseOrder({ id: 'so-2', orderNumber: 59 });

    const serviceOrdersRepositoryMock: jest.Mocked<ServiceOrdersRepository> = {
      findById: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      transitionStatus: jest.fn(),
      createSchedule: jest.fn(),
      registerCheckIn: jest.fn(),
      registerCheckOut: jest.fn()
    };

    const transitionStatusUseCaseMock = {
      execute: jest.fn()
    } as unknown as TransitionServiceOrderStatusUseCase;
    const statusPolicyMock = {} as ServiceOrderStatusPolicy;
    const prismaMock: any = {
      serviceOrderTemplate: {
        findFirst: jest.fn().mockResolvedValue(null)
      },
      client: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'client-1',
          name: 'Cliente de Fluxo',
          deletedAt: null
        }),
        findUnique: jest.fn().mockResolvedValue({
          name: 'Cliente de Fluxo',
          phone: '65999990000',
          mobile: null
        })
      },
      serviceType: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'service-type-1',
          code: 'ST-1',
          name: 'Serviço Teste',
          active: true,
          defaultPriority: 'MEDIUM' as Priority,
          defaultSlaId: null,
          estimatedDurationMinutes: 120,
          checklistTemplate: null,
          subcategory: 'Geral',
          defaultSla: null
        })
      },
      serviceOrderClassificationRule: {
        findMany: jest.fn().mockResolvedValue([])
      },
      serviceOrderDynamicFieldSchema: {
        findMany: jest.fn().mockResolvedValue([])
      },
      teamMember: {
        findMany: jest.fn().mockResolvedValue([])
      },
      serviceOrderClassificationResult: {
        create: jest.fn().mockResolvedValue(undefined)
      },
      serviceOrderDynamicFieldValue: {
        createMany: jest.fn().mockResolvedValue(undefined),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        findMany: jest.fn().mockResolvedValue([])
      },
      serviceOrderGeoLocation: {
        create: jest.fn().mockResolvedValue(undefined),
        findUnique: jest.fn().mockResolvedValue(null)
      },
      serviceOrderHierarchy: {
        create: jest.fn().mockResolvedValue(undefined),
        findFirst: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([])
      },
      serviceOrderAssetLink: {
        create: jest.fn().mockResolvedValue(undefined),
        findMany: jest.fn().mockResolvedValue([])
      },
      attachment: {
        createMany: jest.fn().mockResolvedValue(undefined)
      },
      sLA: {
        findUnique: jest.fn().mockResolvedValue(null)
      },
      contract: {
        findUnique: jest.fn().mockResolvedValue(null)
      },
      serviceOrder: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'so-1',
          status: ServiceOrderStatus.OPEN,
          serviceTypeId: 'service-type-1'
        }),
        findUnique: jest.fn().mockResolvedValue({
          id: 'so-1',
          status: ServiceOrderStatus.OPEN,
          serviceTypeId: 'service-type-1',
          assignedTechnicianId: 'tech-1',
          updatedById: 'user-admin',
          createdById: 'user-admin',
          openedAt: new Date('2026-06-04T20:00:00.000Z'),
          slaDueAt: null
        }),
        update: jest.fn().mockResolvedValue(undefined),
        count: jest.fn().mockResolvedValue(0),
        aggregate: jest.fn().mockResolvedValue({ _sum: { estimatedValue: 0, costValue: 0 } }),
        groupBy: jest.fn().mockResolvedValue([]),
        findMany: jest.fn().mockResolvedValue([]),
        findFirstOrThrow: jest.fn().mockResolvedValue(currentOrder),
        create: jest.fn().mockResolvedValue({
          id: 'so-2',
          orderNumber: 59,
          clientId: 'client-1',
          status: ServiceOrderStatus.OPEN,
          openedAt: new Date('2026-06-04T21:00:00.000Z')
        })
      }
    } as never;

    const auditServiceMock = {
      register: jest.fn().mockResolvedValue(undefined)
    };
    const notificationsServiceMock = {
      createInternalNotification: jest.fn().mockResolvedValue(undefined),
      notifyServiceOrderEvent: jest.fn().mockResolvedValue(undefined)
    };
    const webhooksServiceMock = {
      publishEvent: jest.fn().mockResolvedValue(undefined)
    } as unknown as WebhooksService;

    const service = new ServiceOrdersService(
      serviceOrdersRepositoryMock,
      transitionStatusUseCaseMock,
      statusPolicyMock,
      prismaMock,
      auditServiceMock as never,
      notificationsServiceMock as unknown as NotificationsService,
      webhooksServiceMock
    );

    return {
      service,
      serviceOrdersRepositoryMock,
      transitionStatusUseCaseMock,
      prismaMock,
      auditServiceMock,
      notificationsServiceMock,
      webhooksServiceMock,
      currentOrder,
      createdOrder
    };
  }

  it('creates a service order and persists attachments metadata', async () => {
    const {
      service,
      serviceOrdersRepositoryMock,
      prismaMock,
      createdOrder
    } = buildSut();

    serviceOrdersRepositoryMock.create.mockResolvedValue(createdOrder);

    const result = await service.create(
      {
        clientId: 'client-1',
        serviceTypeId: 'service-type-1',
        title: 'OS nova',
        description: 'Descricao suficiente para a ordem de servico',
        priority: 'HIGH',
        assignedTechnicianId: 'tech-1',
        assignedTeamId: 'team-1',
        estimatedValue: 1500,
        dynamicFields: {
          operationCity: 'Cuiaba'
        },
        attachments: [
          {
            fileName: 'contrato.pdf',
            originalFileName: 'contrato.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 1024,
            storagePath: 'service-orders/contrato.pdf',
            checksum: 'checksum-1',
            category: 'DOCUMENT'
          }
        ]
      },
      actor
    );

    expect(result.id).toBe('so-2');
    expect(serviceOrdersRepositoryMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: 'client-1',
        serviceTypeId: 'service-type-1',
        estimatedValue: 1500,
        assignedTechnicianId: 'tech-1',
        assignedTeamId: 'team-1'
      })
    );
    expect(prismaMock.attachment.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          expect.objectContaining({
            serviceOrderId: 'so-2',
            originalFileName: 'contrato.pdf',
            category: 'DOCUMENT'
          })
        ]
      })
    );
    expect(prismaMock.serviceOrderDynamicFieldValue.createMany).toHaveBeenCalled();
  });

  it('updates a service order and appends new attachments', async () => {
    const { service, serviceOrdersRepositoryMock, prismaMock, currentOrder } = buildSut();

    serviceOrdersRepositoryMock.findById.mockResolvedValue(currentOrder);
    serviceOrdersRepositoryMock.update.mockResolvedValue({
      ...currentOrder,
      title: 'OS atualizada',
      estimatedValue: '1800.00'
    });
    prismaMock.serviceOrderDynamicFieldValue.findMany.mockResolvedValue([
      { fieldKey: 'operationCity', value: 'Cuiaba' }
    ]);

    const result = await service.update(
      'so-1',
      {
        title: 'OS atualizada',
        estimatedValue: 1800,
        internalNotes: 'Notas atualizadas',
        customerNotes: 'Cliente alinhado',
        dynamicFields: {
          operationCity: 'Cuiaba'
        },
        attachments: [
          {
            fileName: 'foto-pos.jpg',
            originalFileName: 'foto-pos.jpg',
            mimeType: 'image/jpeg',
            sizeBytes: 2048,
            storagePath: 'service-orders/foto-pos.jpg',
            checksum: 'checksum-2',
            category: 'AFTER'
          }
        ]
      },
      actor
    );

    expect(serviceOrdersRepositoryMock.update).toHaveBeenCalledWith(
      'so-1',
      expect.objectContaining({
        title: 'OS atualizada',
        estimatedValue: 1800,
        updatedById: actor.sub
      })
    );
    expect(prismaMock.serviceOrderDynamicFieldValue.deleteMany).toHaveBeenCalledWith({
      where: { serviceOrderId: 'so-1' }
    });
    expect(prismaMock.attachment.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          expect.objectContaining({
            serviceOrderId: 'so-1',
            originalFileName: 'foto-pos.jpg',
            category: 'AFTER'
          })
        ]
      })
    );
    expect(result.id).toBe('so-1');
  });

  it('transitions status and emits notifications', async () => {
    const { service, transitionStatusUseCaseMock, notificationsServiceMock, webhooksServiceMock } = buildSut();
    const transitionedOrder = buildBaseOrder({ status: ServiceOrderStatus.OPEN });
    transitionStatusUseCaseMock.execute = jest.fn().mockResolvedValue(transitionedOrder);

    await service.transitionStatus(
      'so-1',
      {
        toStatus: ServiceOrderStatus.OPEN,
        reason: 'Atualizacao manual'
      },
      actor
    );

    expect(transitionStatusUseCaseMock.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        serviceOrderId: 'so-1',
        toStatus: ServiceOrderStatus.OPEN,
        changedById: actor.sub
      })
    );
    expect(notificationsServiceMock.createInternalNotification).toHaveBeenCalled();
    expect(notificationsServiceMock.notifyServiceOrderEvent).toHaveBeenCalledWith(
      'OS_ABERTA',
      expect.objectContaining({
        os: '58',
        cliente: 'Cliente de Fluxo'
      }),
      '65999990000'
    );
    expect(webhooksServiceMock.publishEvent).toHaveBeenCalled();
  });

  it('duplicates a service order including dynamic fields and attachments metadata', async () => {
    const { service, serviceOrdersRepositoryMock, prismaMock, currentOrder, createdOrder } = buildSut();
    serviceOrdersRepositoryMock.findById.mockResolvedValue(currentOrder);
    serviceOrdersRepositoryMock.create.mockResolvedValue(createdOrder);

    await service.duplicate('so-1', actor);

    expect(serviceOrdersRepositoryMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: 'client-1',
        serviceTypeId: 'service-type-1',
        title: 'OS teste - Copia'
      })
    );
    expect(prismaMock.attachment.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          expect.objectContaining({
            originalFileName: 'contrato.pdf',
            category: 'DOCUMENT'
          })
        ]
      })
    );
  });
});
