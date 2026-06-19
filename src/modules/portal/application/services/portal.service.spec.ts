import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import {
  createAuditServiceMock,
  createPrismaServiceMock
} from '../../../../test/service-test-kit';
import { AuditService } from '../../../audit/application/services/audit.service';
import { KnowledgeBaseService } from '../../../knowledge-base/application/services/knowledge-base.service';
import { ServiceOrdersService } from '../../../service-orders/application/services/service-orders.service';

import { PortalService } from './portal.service';

describe('PortalService', () => {
  let service: PortalService;

  const prismaMock: any = createPrismaServiceMock();
  const auditServiceMock = createAuditServiceMock();
  const serviceOrdersServiceMock = {
    create: jest.fn()
  };
  const knowledgeBaseServiceMock = {
    findAll: jest.fn(),
    findPublicBySlug: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.client = {
      findFirst: jest.fn(),
      create: jest.fn()
    };
    prismaMock.user = {
      findUnique: jest.fn(),
      create: jest.fn()
    };
    prismaMock.portalTicket = {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn()
    };
    prismaMock.serviceType = {
      findFirst: jest.fn(),
      upsert: jest.fn()
    };
    prismaMock.serviceCategory = {
      upsert: jest.fn()
    };

    prismaMock.serviceType.findFirst.mockResolvedValue({
      id: 'service-type-1',
      code: 'PORTAL-GERAL',
      name: 'Atendimento Geral Portal'
    });
    prismaMock.client.findFirst.mockResolvedValue({
      id: 'client-1',
      name: 'Cliente Portal'
    });
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'portal-user-1',
      email: 'portal@oms.local',
      fullName: 'Portal Autoatendimento',
      status: 'ACTIVE',
      mustChangePassword: false
    });
    prismaMock.portalTicket.findUnique.mockResolvedValue(null);
    prismaMock.portalTicket.create.mockResolvedValue({ id: 'ticket-1' });
    serviceOrdersServiceMock.create.mockResolvedValue({
      id: 'so-1',
      orderNumber: 1001,
      status: 'OPEN'
    });
    knowledgeBaseServiceMock.findAll.mockResolvedValue({
      items: [{ id: 'article-1' }]
    });
    knowledgeBaseServiceMock.findPublicBySlug.mockResolvedValue({
      id: 'article-1',
      slug: 'como-usar-o-portal'
    });

    const module = await Test.createTestingModule({
      providers: [
        PortalService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditService, useValue: auditServiceMock },
        { provide: ServiceOrdersService, useValue: serviceOrdersServiceMock },
        { provide: KnowledgeBaseService, useValue: knowledgeBaseServiceMock }
      ]
    }).compile();

    service = module.get(PortalService);
  });

  it('deve abrir chamado publico e persistir protocolo', async () => {
    const result = await service.openTicket({
      requesterName: 'Joao da Silva',
      requesterEmail: 'Joao@Example.com',
      requesterPhone: '65999990000',
      title: 'Ar-condicionado parado',
      description: 'Nao esta gelando',
      priority: 'HIGH'
    } as any);

    expect(result).toEqual(
      expect.objectContaining({
        message: 'Chamado aberto com sucesso',
        serviceOrderId: 'so-1',
        orderNumber: 1001,
        status: 'OPEN',
        trackingCode: expect.any(String)
      })
    );
    expect(serviceOrdersServiceMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: 'client-1',
        serviceTypeId: 'service-type-1',
        title: 'Ar-condicionado parado',
        customerNotes: 'Solicitante: Joao da Silva <Joao@Example.com>'
      }),
      expect.objectContaining({
        sub: 'portal-user-1',
        roles: ['CLIENT']
      })
    );
    expect(prismaMock.portalTicket.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          trackingCode: result.trackingCode,
          serviceOrderId: 'so-1',
          requesterEmail: 'joao@example.com'
        })
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'PORTAL_TICKET_CREATED',
        resource: 'portal_ticket',
        resourceId: 'so-1'
      })
    );
  });

  it('deve rastrear chamado pelo protocolo e e-mail', async () => {
    prismaMock.portalTicket.findFirst.mockResolvedValue({
      trackingCode: 'OS-ABC123',
      requesterName: 'Joao da Silva',
      requesterEmail: 'joao@example.com',
      serviceOrderId: 'so-1'
    });
    prismaMock.serviceOrder = {
      findUnique: jest.fn().mockResolvedValue({
        id: 'so-1',
        orderNumber: 1001,
        title: 'Ar-condicionado parado',
        description: 'Nao esta gelando',
        status: 'OPEN',
        priority: 'HIGH',
        openedAt: new Date('2026-06-13T10:00:00Z'),
        scheduledStartAt: null,
        completedAt: null,
        statusHistory: [{ id: 'history-1' }]
      })
    };

    const result = await service.trackTicket('OS-ABC123', 'joao@example.com');

    expect(result).toEqual(
      expect.objectContaining({
        trackingCode: 'OS-ABC123',
        requesterName: 'Joao da Silva',
        serviceOrder: expect.objectContaining({
          id: 'so-1',
          orderNumber: 1001
        }),
        statusHistory: [{ id: 'history-1' }]
      })
    );
  });

  it('deve delegar artigos publicados para a base de conhecimento', async () => {
    const result = await service.listPublicArticles({
      search: 'portal'
    } as any);

    expect(knowledgeBaseServiceMock.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        search: 'portal',
        publishedOnly: true
      })
    );
    expect(result).toEqual({ items: [{ id: 'article-1' }] });
  });
});
