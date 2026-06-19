import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import {
  createAuditServiceMock,
  createPrismaServiceMock,
  createTestActor
} from '../../../../test/service-test-kit';
import { AuditService } from '../../../audit/application/services/audit.service';

import { WebhooksService } from './webhooks.service';

describe('WebhooksService', () => {
  let service: WebhooksService;

  const prismaMock: any = createPrismaServiceMock();
  const auditServiceMock = createAuditServiceMock();

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.webhookSubscription = {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      delete: jest.fn()
    };
    prismaMock.webhookDelivery = {
      create: jest.fn(),
      update: jest.fn()
    };
    prismaMock.$transaction.mockResolvedValue([]);

    prismaMock.webhookSubscription.create.mockResolvedValue({
      id: 'sub-1',
      eventType: 'os.created',
      targetUrl: 'https://example.test/webhooks'
    });
    prismaMock.webhookSubscription.findMany.mockResolvedValue([]);
    prismaMock.webhookSubscription.findUnique.mockResolvedValue({
      id: 'sub-1',
      eventType: 'os.created',
      targetUrl: 'https://example.test/webhooks',
      isActive: true,
      secret: 'secret-1',
      timeoutSeconds: 3,
      maxRetries: 1
    });
    prismaMock.webhookDelivery.create.mockResolvedValue({ id: 'delivery-1' });
    prismaMock.webhookDelivery.update.mockResolvedValue({ id: 'delivery-1' });

    const module = await Test.createTestingModule({
      providers: [
        WebhooksService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditService, useValue: auditServiceMock }
      ]
    }).compile();

    service = module.get(WebhooksService);
  });

  it('deve criar assinatura de webhook e auditar', async () => {
    const result = await service.createSubscription(
      {
        eventType: ' os.created ',
        targetUrl: 'https://example.test/webhooks',
        secret: 'secret-1'
      } as any,
      createTestActor({ sub: 'user-1' })
    );

    expect(result).toEqual(expect.objectContaining({ id: 'sub-1' }));
    expect(prismaMock.webhookSubscription.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          eventType: 'os.created'
        })
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'WEBHOOK_SUBSCRIPTION_CREATED',
        resourceId: 'sub-1'
      })
    );
  });

  it('deve listar assinaturas com filtro e paginacao', async () => {
    prismaMock.webhookSubscription.findMany.mockResolvedValue([{ id: 'sub-1' }]);
    prismaMock.webhookSubscription.count.mockResolvedValue(1);
    prismaMock.$transaction.mockResolvedValue([[{ id: 'sub-1' }], 1]);

    const result = await service.listSubscriptions({
      page: 1,
      limit: 10,
      eventType: 'os.created',
      isActive: true
    } as any);

    expect(result.meta).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1
    });
    expect(prismaMock.webhookSubscription.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { eventType: 'os.created', isActive: true }
      })
    );
  });

  it('deve publicar evento e registrar entrega com sucesso', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch' as any).mockResolvedValue({
      status: 200,
      text: async () => 'ok'
    } as Response);

    prismaMock.webhookSubscription.findMany.mockResolvedValue([
      { id: 'sub-1', eventType: 'os.created', isActive: true }
    ]);
    prismaMock.webhookSubscription.findUnique.mockResolvedValue({
      id: 'sub-1',
      eventType: 'os.created',
      targetUrl: 'https://example.test/webhooks',
      isActive: true,
      secret: 'secret-1',
      timeoutSeconds: 3,
      maxRetries: 1
    });

    await service.publishEvent('os.created', { orderId: 'so-1' });

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://example.test/webhooks',
      expect.objectContaining({
        method: 'POST'
      })
    );
    expect(prismaMock.webhookDelivery.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'SUCCESS',
          httpStatus: 200
        })
      })
    );

    fetchSpy.mockRestore();
  });
});
