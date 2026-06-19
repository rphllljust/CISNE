import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import {
  createAuditRequestContextMock,
  createPrismaServiceMock,
  createTestActor
} from '../../../../test/service-test-kit';

import { AuditRequestContextService } from './audit-request-context.service';
import { AuditService } from './audit.service';

describe('AuditService', () => {
  let service: AuditService;

  const prismaMock: any = createPrismaServiceMock();
  const requestContextMock = createAuditRequestContextMock();

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.auditLog = {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      groupBy: jest.fn()
    };
    prismaMock.loginHistory = {
      findMany: jest.fn(),
      count: jest.fn()
    };

    requestContextMock.get.mockReturnValue({
      requestId: 'req-1',
      ip: '127.0.0.1',
      method: 'POST',
      path: '/users',
      userAgent: 'jest',
      user: {
        ...createTestActor({
          sub: 'user-1',
          email: 'admin@test.local',
          fullName: 'Admin User',
          roles: ['SUPER_ADMIN']
        }),
        id: 'user-1'
      } as any
    });

    const module = await Test.createTestingModule({
      providers: [
        AuditService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditRequestContextService, useValue: requestContextMock }
      ]
    }).compile();

    service = module.get(AuditService);
  });

  it('deve sanitizar dados sensiveis ao registrar auditoria', async () => {
    await service.register({
      action: 'USER_CREATE',
      resource: 'user',
      before: {
        password: 'secret',
        nested: { token: 'abc123' },
        list: [{ apiKey: 'xyz' }]
      },
      after: {
        password: 'new-secret',
        status: 'ACTIVE'
      },
      metadata: {
        authorization: 'Bearer x',
        custom: 'ok'
      }
    });

    expect(prismaMock.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: 'user-1',
          userName: 'Admin User',
          userEmail: 'admin@test.local',
          userRole: 'SUPER_ADMIN',
          action: 'USER_CREATE',
          actionType: 'CREATE',
          status: 'SUCCESS',
          before: {
            password: '[REDACTED]',
            nested: { token: '[REDACTED]' },
            list: [{ apiKey: '[REDACTED]' }]
          },
          after: {
            password: '[REDACTED]',
            status: 'ACTIVE'
          },
          metadata: {
            authorization: '[REDACTED]',
            custom: 'ok',
            requestId: 'req-1'
          }
        })
      })
    );
  });

  it('deve paginar logs de auditoria', async () => {
    prismaMock.auditLog.findMany.mockResolvedValue([{ id: 'log-1' }]);
    prismaMock.auditLog.count.mockResolvedValue(1);
    prismaMock.$transaction.mockResolvedValue([[{ id: 'log-1' }], 1]);

    const result = await service.findAuditLogs({
      page: 1,
      limit: 10,
      search: 'login',
      sort: 'createdAt:asc'
    } as any);

    expect(result.meta).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1
    });
    expect(prismaMock.auditLog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          AND: expect.any(Array)
        }),
        orderBy: { createdAt: 'asc' }
      })
    );
  });

  it('deve listar historico de login com filtro por e-mail', async () => {
    prismaMock.loginHistory.findMany.mockResolvedValue([{ id: 'login-1' }]);
    prismaMock.loginHistory.count.mockResolvedValue(1);
    prismaMock.$transaction.mockResolvedValue([[{ id: 'login-1' }], 1]);

    const result = await service.findLoginHistory({
      page: 2,
      limit: 5,
      email: 'user@test.local'
    } as any);

    expect(result.meta).toEqual({
      page: 2,
      limit: 5,
      total: 1,
      totalPages: 1
    });
    expect(prismaMock.loginHistory.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          email: expect.objectContaining({
            contains: 'user@test.local'
          })
        })
      })
    );
  });
});
