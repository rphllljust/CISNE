import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import {
  createAuditServiceMock,
  createPrismaServiceMock,
  createTestActor
} from '../../../../test/service-test-kit';
import { AuditService } from '../../../audit/application/services/audit.service';
import { NotificationsService } from '../../../notifications/application/services/notifications.service';
import { WebhooksService } from '../../../webhooks/application/services/webhooks.service';

import { BudgetApprovalService } from './budget-approval.service';

describe('BudgetApprovalService', () => {
  let service: BudgetApprovalService;

  const prismaMock: any = createPrismaServiceMock();
  const auditServiceMock = createAuditServiceMock();
  const notificationsServiceMock = {
    createInternalNotification: jest.fn()
  };
  const webhooksServiceMock = {
    publishEvent: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.serviceOrder = {
      findFirst: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn()
    };

    prismaMock.serviceOrder.findFirst.mockResolvedValue({
      id: 'so-1',
      orderNumber: 123,
      budgetRequiresApproval: true,
      budgetApprovalStatus: 'PENDING',
      createdById: 'creator-1',
      client: { name: 'Cliente 1' }
    });
    prismaMock.serviceOrder.update.mockResolvedValue({ id: 'so-1' });
    prismaMock.serviceOrder.findMany.mockResolvedValue([{ id: 'so-1' }]);
    prismaMock.serviceOrder.count.mockResolvedValue(1);
    prismaMock.$transaction.mockResolvedValue([[{ id: 'so-1' }], 1]);

    const module = await Test.createTestingModule({
      providers: [
        BudgetApprovalService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditService, useValue: auditServiceMock },
        { provide: NotificationsService, useValue: notificationsServiceMock },
        { provide: WebhooksService, useValue: webhooksServiceMock }
      ]
    }).compile();

    service = module.get(BudgetApprovalService);
  });

  it('deve aprovar orçamento, notificar e publicar evento', async () => {
    const result = await service.processApproval(
      {
        serviceOrderId: 'so-1',
        decision: 'APPROVED'
      } as any,
      createTestActor({ sub: 'manager-1' })
    );

    expect(result).toEqual(
      expect.objectContaining({
        serviceOrderId: 'so-1',
        decision: 'APPROVED',
        processedAt: expect.any(String)
      })
    );
    expect(prismaMock.serviceOrder.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'so-1' },
        data: expect.objectContaining({
          budgetApprovalStatus: 'APPROVED',
          budgetApprovedById: 'manager-1',
          budgetRejectionReason: null
        })
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'BUDGET_APPROVED',
        resourceId: 'so-1'
      })
    );
    expect(notificationsServiceMock.createInternalNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'creator-1',
        relatedEntityId: 'so-1',
        type: 'BUDGET_DECISION'
      })
    );
    expect(webhooksServiceMock.publishEvent).toHaveBeenCalledWith(
      'service_order.budget_decision',
      expect.objectContaining({
        serviceOrderId: 'so-1',
        decision: 'APPROVED'
      })
    );
  });

  it('deve listar aprovações pendentes com paginação', async () => {
    prismaMock.$transaction.mockResolvedValueOnce([[{ id: 'so-1' }], 1]);

    const result = await service.listPendingApprovals(2, 5);

    expect(result.meta).toEqual({
      page: 2,
      limit: 5,
      total: 1,
      totalPages: 1
    });
    expect(prismaMock.serviceOrder.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 5,
        take: 5,
        where: expect.objectContaining({
          budgetRequiresApproval: true,
          budgetApprovalStatus: 'PENDING'
        })
      })
    );
  });

  it('deve bloquear decisão quando a OS não exigir aprovação', async () => {
    prismaMock.serviceOrder.findFirst.mockResolvedValueOnce({
      id: 'so-1',
      orderNumber: 123,
      budgetRequiresApproval: false,
      budgetApprovalStatus: 'PENDING',
      createdById: 'creator-1',
      client: { name: 'Cliente 1' }
    });

    await expect(
      service.processApproval(
        {
          serviceOrderId: 'so-1',
          decision: 'REJECTED',
          reason: 'Sem orçamento'
        } as any,
        createTestActor({ sub: 'manager-1' })
      )
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('deve sinalizar OS inexistente', async () => {
    prismaMock.serviceOrder.findFirst.mockResolvedValueOnce(null);

    await expect(
      service.processApproval(
        {
          serviceOrderId: 'missing',
          decision: 'APPROVED'
        } as any,
        createTestActor()
      )
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
