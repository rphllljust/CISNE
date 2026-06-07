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

describe('ServiceOrdersService notification regression', () => {
  it('does not pass a userId to WhatsApp service notifications during status transition', async () => {
    const transitionResult: ServiceOrderView = {
      id: 'so-1',
      orderNumber: 58,
      clientId: 'client-1',
      serviceTypeId: 'service-type-1',
      contractId: null,
      slaId: null,
      assignedTeamId: null,
      assignedTechnicianId: null,
      locationAddressId: null,
      title: 'OS teste',
      description: 'Regressao de notificacao',
      priority: 'HIGH' as Priority,
      estimatedValue: null,
      costValue: null,
      status: ServiceOrderStatus.OPEN,
      openedAt: new Date('2026-06-04T20:00:00.000Z'),
      scheduledStartAt: null,
      scheduledEndAt: null,
      startedAt: null,
      completedAt: null,
      canceledAt: null,
      windowStart: null,
      windowEnd: null,
      internalNotes: null,
      customerNotes: null,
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
        name: 'Cliente de Regressao',
        taxId: '00000000000000',
        email: null,
        phone: '65999990000',
        mobile: null,
        contactName: null,
        city: null,
        state: null
      },
      serviceType: {
        id: 'service-type-1',
        code: 'ST-1',
        name: 'Servico Teste',
        categoryId: 'category-1',
        categoryCode: 'CAT',
        categoryName: 'Categoria',
        subcategory: null
      },
      assignedTeam: null,
      assignedTechnician: null,
      locationAddress: null,
      attachments: [],
      comments: [],
      dynamicFields: [],
      statusHistory: []
    };

    const serviceOrdersRepositoryMock = {} as ServiceOrdersRepository;
    const transitionStatusUseCaseMock = {
      execute: jest.fn().mockResolvedValue(transitionResult)
    } as unknown as TransitionServiceOrderStatusUseCase;
    const statusPolicyMock = {} as ServiceOrderStatusPolicy;
    const prismaMock = {
      client: {
        findUnique: jest.fn().mockResolvedValue({
          name: 'Cliente de Regressao',
          phone: '65999990000',
          mobile: null
        })
      }
    } as never;
    const auditServiceMock = {
      register: jest.fn().mockResolvedValue(undefined)
    } as unknown as { register: jest.Mock };
    const notificationsServiceMock = {
      createInternalNotification: jest.fn().mockResolvedValue(undefined),
      notifyServiceOrderEvent: jest.fn().mockResolvedValue(undefined)
    } as unknown as {
      createInternalNotification: jest.Mock;
      notifyServiceOrderEvent: jest.Mock;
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

    const actor: JwtUserPayload = {
      sub: 'user-admin',
      email: 'admin@oms.local',
      fullName: 'Administrador OMS',
      status: 'ACTIVE',
      mustChangePassword: false,
      roles: ['SUPER_ADMIN'],
      permissions: ['service-orders:transition']
    };

    await service.transitionStatus(
      'so-1',
      {
        toStatus: ServiceOrderStatus.OPEN,
        reason: 'transicao manual'
      },
      actor
    );

    expect(notificationsServiceMock.notifyServiceOrderEvent).toHaveBeenCalledTimes(1);
    const call = notificationsServiceMock.notifyServiceOrderEvent.mock.calls[0];
    expect(call).toHaveLength(3);
    expect(call[0]).toBe('OS_ABERTA');
    expect(call[1]).toEqual(
      expect.objectContaining({
        os: '58',
        cliente: 'Cliente de Regressao'
      })
    );
    expect(call[2]).toBe('65999990000');
    expect(call[3]).toBeUndefined();
    expect(auditServiceMock.register).toHaveBeenCalled();
    expect(webhooksServiceMock.publishEvent).toHaveBeenCalled();
  });
});
