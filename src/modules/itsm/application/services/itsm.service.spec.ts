import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ChangeStatus, Priority, ProblemActionStatus, ProblemStatus } from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import {
  createAuditServiceMock,
  createPrismaServiceMock,
  createTestActor
} from '../../../../test/service-test-kit';
import { AuditService } from '../../../audit/application/services/audit.service';

import { ItsmService } from './itsm.service';

describe('ItsmService', () => {
  let service: ItsmService;

  const prismaMock: any = createPrismaServiceMock();
  const auditServiceMock = createAuditServiceMock();

  const buildProblem = (overrides: Record<string, unknown> = {}) => ({
    id: 'problem-1',
    code: 'PRB-001',
    title: 'Problema 1',
    description: 'Descricao',
    priority: Priority.HIGH,
    impact: 'Impacto',
    rootCause: 'Causa',
    workaround: 'Contorno',
    ownerId: 'owner-1',
    openedById: 'user-1',
    relatedServiceOrderId: null,
    status: ProblemStatus.OPEN,
    openedAt: new Date('2026-06-14T10:00:00Z'),
    resolvedAt: null,
    closedAt: null,
    owner: { id: 'owner-1', fullName: 'Owner', email: 'owner@test.local' },
    openedBy: { id: 'user-1', fullName: 'User', email: 'user@test.local' },
    _count: {
      incidents: 1,
      comments: 1,
      attachments: 0,
      actionPlans: 1,
      risks: 1
    },
    comments: [
      {
        id: 'comment-1',
        message: 'Comentario',
        createdAt: new Date('2026-06-14T11:00:00Z'),
        author: { id: 'user-1', fullName: 'User', email: 'user@test.local' }
      }
    ],
    incidents: [{ id: 'incident-1', title: 'Incidente' }],
    actionPlans: [
      {
        id: 'action-1',
        title: 'Acao',
        owner: { id: 'owner-1', fullName: 'Owner', email: 'owner@test.local' }
      }
    ],
    risks: [
      {
        id: 'risk-1',
        title: 'Risco',
        owner: { id: 'owner-1', fullName: 'Owner', email: 'owner@test.local' }
      }
    ],
    attachments: [],
    history: [],
    changeRequests: [],
    ...overrides
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.problemRecord = {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn()
    };
    prismaMock.problemHistory = {
      create: jest.fn()
    };
    prismaMock.problemComment = {
      create: jest.fn(),
      findMany: jest.fn()
    };
    prismaMock.problemAttachment = {
      create: jest.fn(),
      findMany: jest.fn()
    };
    prismaMock.problemIncident = {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn()
    };
    prismaMock.problemActionPlan = {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn()
    };
    prismaMock.problemRisk = {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn()
    };
    prismaMock.changeRequest = {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn()
    };
    prismaMock.$transaction = jest.fn();

    prismaMock.problemRecord.findUnique.mockResolvedValue(null);
    prismaMock.problemRecord.create.mockResolvedValue(buildProblem());
    prismaMock.problemRecord.findMany.mockResolvedValue([buildProblem()]);
    prismaMock.problemRecord.count.mockResolvedValue(1);
    prismaMock.problemRecord.update.mockResolvedValue(
      buildProblem({
        status: ProblemStatus.RESOLVED,
        resolvedAt: new Date('2026-06-14T12:00:00Z')
      })
    );
    prismaMock.problemHistory.create.mockResolvedValue({});

    prismaMock.changeRequest.findUnique.mockResolvedValue(null);
    prismaMock.changeRequest.create.mockResolvedValue({
      id: 'change-1',
      code: 'CHG-001',
      title: 'Mudanca 1',
      category: 'STANDARD',
      status: ChangeStatus.DRAFT
    });
    prismaMock.changeRequest.findMany.mockResolvedValue([
      {
        id: 'change-1',
        code: 'CHG-001',
        title: 'Mudanca 1',
        category: 'STANDARD',
        status: ChangeStatus.DRAFT,
        problem: { id: 'problem-1', code: 'PRB-001', title: 'Problema 1', status: ProblemStatus.OPEN }
      }
    ]);
    prismaMock.changeRequest.count.mockResolvedValue(1);
    prismaMock.changeRequest.update.mockResolvedValue({
      id: 'change-1',
      code: 'CHG-001',
      title: 'Mudanca 1',
      category: 'STANDARD',
      status: ChangeStatus.APPROVED
    });

    prismaMock.$transaction.mockResolvedValue([[buildProblem()], 1]);
    prismaMock.problemIncident.count.mockResolvedValue(1);
    prismaMock.problemActionPlan.count.mockResolvedValue(1);
    prismaMock.problemRisk.count.mockResolvedValue(1);
    prismaMock.problemIncident.findMany.mockResolvedValue([]);
    prismaMock.problemActionPlan.findMany.mockResolvedValue([]);
    prismaMock.problemRisk.findMany.mockResolvedValue([]);

    const module = await Test.createTestingModule({
      providers: [
        ItsmService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditService, useValue: auditServiceMock }
      ]
    }).compile();

    service = module.get(ItsmService);
  });

  it('deve criar problema, registrar historico e auditar', async () => {
    const result = await service.createProblem(
      {
        code: 'PRB-001',
        title: 'Problema 1',
        description: 'Descricao',
        priority: Priority.HIGH
      } as any,
      createTestActor({ sub: 'user-1' })
    );

    expect(result).toEqual(expect.objectContaining({ id: 'problem-1', code: 'PRB-001' }));
    expect(prismaMock.problemRecord.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          code: 'PRB-001',
          openedById: 'user-1'
        })
      })
    );
    expect(prismaMock.problemHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          problemId: 'problem-1',
          action: 'PROBLEM_CREATED'
        })
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'PROBLEM_CREATED',
        resourceId: 'problem-1'
      })
    );
  });

  it('deve listar problemas com paginação e filtros', async () => {
    prismaMock.$transaction.mockResolvedValueOnce([[buildProblem()], 1]);

    const result = await service.listProblems({
      page: 2,
      limit: 10,
      status: ProblemStatus.OPEN,
      priority: Priority.HIGH,
      search: 'Problema'
    } as any);

    expect(result.meta).toEqual({
      page: 2,
      limit: 10,
      total: 1,
      totalPages: 1
    });
    expect(prismaMock.problemRecord.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: ProblemStatus.OPEN,
          priority: Priority.HIGH,
          OR: expect.any(Array)
        }),
        skip: 10,
        take: 10
      })
    );
  });

  it('deve atualizar problema e preencher resolvedAt automaticamente', async () => {
    prismaMock.problemRecord.findUnique
      .mockResolvedValueOnce(buildProblem({ resolvedAt: null, status: ProblemStatus.OPEN }))
      .mockResolvedValueOnce(buildProblem({ resolvedAt: null, status: ProblemStatus.OPEN }));

    const result = await service.updateProblem(
      'problem-1',
      {
        status: ProblemStatus.RESOLVED
      } as any,
      createTestActor({ sub: 'user-2' })
    );

    expect(result).toEqual(expect.objectContaining({ status: ProblemStatus.RESOLVED }));
    expect(prismaMock.problemRecord.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'problem-1' },
        data: expect.objectContaining({
          resolvedAt: expect.any(Date)
        })
      })
    );
    expect(prismaMock.problemHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'PROBLEM_UPDATED'
        })
      })
    );
  });

  it('deve criar mudança vinculada a problema e auditar', async () => {
    prismaMock.problemRecord.findUnique.mockResolvedValueOnce({ id: 'problem-1' });

    const result = await service.createChange(
      {
        code: 'CHG-001',
        title: 'Mudanca 1',
        description: 'Descricao',
        category: 'STANDARD',
        riskLevel: 'LOW',
        problemId: 'problem-1'
      } as any,
      createTestActor({ sub: 'user-3' })
    );

    expect(result).toEqual(expect.objectContaining({ id: 'change-1', code: 'CHG-001' }));
    expect(prismaMock.changeRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          requestedById: 'user-3',
          problemId: 'problem-1'
        })
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'CHANGE_REQUEST_CREATED',
        resourceId: 'change-1'
      })
    );
  });

  it('deve calcular métricas operacionais do ITSM', async () => {
    prismaMock.problemRecord.count.mockResolvedValueOnce(5);
    prismaMock.changeRequest.count.mockResolvedValueOnce(2);
    prismaMock.problemIncident.count.mockResolvedValueOnce(3);
    prismaMock.problemRecord.findMany.mockResolvedValueOnce([
      {
        openedAt: new Date('2026-06-14T08:00:00Z'),
        resolvedAt: new Date('2026-06-14T12:00:00Z')
      }
    ]);
    prismaMock.problemActionPlan.count.mockResolvedValueOnce(1);
    prismaMock.problemRisk.count.mockResolvedValueOnce(1);

    const result = await service.metrics({ onlyOpen: true } as any);

    expect(result).toEqual(
      expect.objectContaining({
        totalProblems: 5,
        totalChanges: 2,
        linkedIncidents: 3,
        openActions: 1,
        openRisks: 1,
        meanResolutionHours: 4
      })
    );
  });

  it('deve rejeitar problema duplicado', async () => {
    prismaMock.problemRecord.findUnique.mockResolvedValueOnce({ id: 'problem-existing' });

    await expect(
      service.createProblem(
        {
          code: 'PRB-001',
          title: 'Problema 1',
          description: 'Descricao'
        } as any,
        createTestActor()
      )
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('deve rejeitar atualização de problema inexistente', async () => {
    prismaMock.problemRecord.findUnique.mockResolvedValueOnce(null);

    await expect(
      service.updateProblem(
        'missing',
        {
          status: ProblemStatus.CLOSED
        } as any,
        createTestActor()
      )
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
