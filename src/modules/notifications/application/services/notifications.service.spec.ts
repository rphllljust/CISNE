import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import {
  createAuditServiceMock,
  createPrismaServiceMock,
  createTestActor
} from '../../../../test/service-test-kit';
import { AuditService } from '../../../audit/application/services/audit.service';

import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let service: NotificationsService;

  const prismaMock: any = createPrismaServiceMock();
  const auditServiceMock = createAuditServiceMock();

  const makeNotificationRecord = (overrides: Record<string, unknown> = {}) => ({
    id: 'notification-1',
    title: 'Titulo',
    message: 'Mensagem',
    type: 'INFO',
    category: 'OPERATIONAL',
    module: 'dashboard',
    priority: 'MEDIUM',
    severity: 'INFO',
    state: 'UNREAD',
    status: 'PENDING',
    userId: 'user-1',
    recipientRole: null,
    relatedEntity: null,
    relatedEntityId: null,
    actionUrl: null,
    metadata: null,
    payload: null,
    readAt: null,
    archivedAt: null,
    resolvedAt: null,
    expiresAt: null,
    actionRequired: false,
    createdAt: new Date('2026-06-13T12:00:00Z'),
    updatedAt: new Date('2026-06-13T12:00:00Z'),
    sentAt: null,
    createdById: null,
    ...overrides
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.notification = {
      create: jest.fn(),
      update: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn()
    };
    prismaMock.notificationEvent = {
      create: jest.fn()
    };
    prismaMock.notificationPreference = {
      findMany: jest.fn(),
      upsert: jest.fn()
    };
    prismaMock.$transaction.mockResolvedValue([]);

    prismaMock.notification.create.mockResolvedValue(makeNotificationRecord());
    prismaMock.notification.findFirst.mockResolvedValue(makeNotificationRecord());
    prismaMock.notification.findMany.mockResolvedValue([makeNotificationRecord()]);
    prismaMock.notification.count.mockResolvedValue(1);

    const module = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditService, useValue: auditServiceMock }
      ]
    }).compile();

    service = module.get(NotificationsService);
  });

  it('deve criar notificacao interna e registrar evento', async () => {
    prismaMock.notification.create.mockResolvedValue(
      makeNotificationRecord({
        id: 'notification-2',
        title: 'Alerta operacional',
        message: 'Algo aconteceu',
        type: 'ALERT',
        category: 'OPERATIONAL',
        module: 'dashboard',
        payload: { severity: 'low' },
        metadata: { severity: 'low' },
        createdById: 'user-123'
      })
    );

    const result = await service.createNotification({
      title: 'Alerta operacional',
      message: 'Algo aconteceu',
      type: 'ALERT',
      category: 'OPERATIONAL',
      module: 'dashboard',
      payload: { severity: 'low' },
      createdById: 'user-123'
    });

    expect(result).toEqual(
      expect.objectContaining({
        id: 'notification-2',
        title: 'Alerta operacional',
        type: 'ALERT',
        category: 'OPERATIONAL'
      })
    );
    expect(prismaMock.notificationEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          notificationId: 'notification-2',
          eventType: 'CREATED',
          userId: 'user-123'
        })
      })
    );
    expect(auditServiceMock.register).not.toHaveBeenCalled();
  });

  it('deve retornar preferencias padrao quando o usuario nao possui configuracoes', async () => {
    prismaMock.notificationPreference.findMany.mockResolvedValue([]);

    const result = await service.getPreferences(
      createTestActor({ sub: 'user-123', permissions: [] })
    );

    expect(result).toEqual(
      expect.objectContaining({
        userId: 'user-123'
      })
    );
    expect((result as any).preferences).toHaveLength(9);
    expect((result as any).preferences[0]).toEqual(
      expect.objectContaining({
        module: 'service-orders',
        type: 'SLA',
        enabled: true
      })
    );
  });

  it('deve salvar preferencias do usuario em lote e auditar a atualizacao', async () => {
    prismaMock.notificationPreference.upsert.mockResolvedValue(
      {
        id: 'pref-1'
      }
    );
    prismaMock.$transaction.mockResolvedValue([
      {
        id: 'pref-1',
        module: 'service-orders',
        type: 'SLA',
        enabled: false
      }
    ]);

    const result = await service.updatePreferences(createTestActor(), {
      preferences: [
        {
          module: 'service-orders',
          type: 'SLA',
          enabled: false,
          receiveInApp: true,
          receiveEmail: false,
          receiveCriticalOnly: true
        }
      ]
    } as any);

    expect(prismaMock.notificationPreference.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId_module_type: {
            userId: 'user-123',
            module: 'service-orders',
            type: 'SLA'
          }
        }
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'NOTIFICATION_PREFERENCES_UPDATED',
        module: 'notifications',
        metadata: { total: 1 }
      })
    );
    expect(result).toEqual({
      preferences: [
        {
          id: 'pref-1',
          module: 'service-orders',
          type: 'SLA',
          enabled: false
        }
      ]
    });
  });
});
