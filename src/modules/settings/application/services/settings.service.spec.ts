import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import {
  makeCompanySetting,
  makeIntegrationSetting,
  makePermission,
  makePlatformSetting,
  makeReferenceData,
  makeReferenceDataType,
  makeRole
} from '../../../../test/factories/settings.factory';
import { AuditService } from '../../../audit/application/services/audit.service';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';

import { SettingsService } from './settings.service';

describe('SettingsService', () => {
  let service: SettingsService;

  const auditServiceMock = {
    register: jest.fn()
  };

  const prismaMock = {
    companySetting: {
      findFirst: jest.fn(),
      upsert: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    },
    platformSetting: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      upsert: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    },
    referenceDataType: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      upsert: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    },
    referenceData: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    },
    role: {
      findMany: jest.fn(),
      findUnique: jest.fn()
    },
    permission: {
      findMany: jest.fn()
    },
    rolePermission: {
      deleteMany: jest.fn(),
      createMany: jest.fn()
    },
    integrationSetting: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      upsert: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    },
    $transaction: jest.fn()
  } as any;

  const actor: JwtUserPayload = {
    sub: 'user-123',
    email: 'admin@test.local',
    fullName: 'Admin User',
    status: 'ACTIVE',
    mustChangePassword: false,
    roles: ['SUPER_ADMIN'],
    permissions: ['settings:write']
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.companySetting.findFirst.mockResolvedValue(makeCompanySetting());
    prismaMock.companySetting.upsert.mockResolvedValue(makeCompanySetting());
    prismaMock.platformSetting.findUnique.mockResolvedValue(makePlatformSetting());
    prismaMock.platformSetting.upsert.mockResolvedValue(makePlatformSetting());
    prismaMock.referenceDataType.upsert.mockImplementation(({ where, create, update }: any) =>
      Promise.resolve(
        makeReferenceDataType({
          id: `type-${where.code}`,
          code: where.code,
          name: create?.name ?? update?.name ?? 'Tipo',
          module: create?.module ?? update?.module ?? 'Modulo',
          isSystem: true
        })
      )
    );
    prismaMock.referenceData.findUnique.mockResolvedValue(
      makeReferenceData({}, makeReferenceDataType({ id: 'type-service-order', code: 'service_order_status' }))
    );
    prismaMock.referenceData.create.mockImplementation(({ data }: any) =>
      Promise.resolve(
        makeReferenceData(
          {
            id: `ref-${data.code}`,
            typeId: data.typeId,
            code: data.code,
            name: data.name,
            description: data.description ?? null,
            module: data.module,
            isActive: data.isActive,
            displayOrder: data.displayOrder,
            metadata: null
          },
          makeReferenceDataType({ id: data.typeId, code: 'service_order_status' })
        )
      )
    );
    prismaMock.referenceDataType.findMany.mockResolvedValue([
      makeReferenceDataType({
        id: 'type-service-order',
        code: 'service_order_status',
        name: 'Status de Ordem de Servico',
        module: 'Ordem de Servico'
      })
    ]);
    prismaMock.referenceData.findMany.mockResolvedValue([
      makeReferenceData(
        {
          id: 'ref-1',
          typeId: 'type-service-order',
          code: 'aberta',
          name: 'Aberta',
          module: 'Ordem de Servico',
          displayOrder: 0
        },
        makeReferenceDataType({
          id: 'type-service-order',
          code: 'service_order_status',
          name: 'Status de Ordem de Servico',
          module: 'Ordem de Servico'
        })
      )
    ]);
    prismaMock.referenceData.count.mockResolvedValue(1);
    prismaMock.role.findMany.mockResolvedValue([
      {
        ...makeRole({
          id: 'role-1',
          name: 'SUPER_ADMIN'
        }),
        rolePermissions: [
          {
            permission: makePermission({ code: 'settings:read' })
          }
        ]
      }
    ]);
    prismaMock.permission.findMany.mockResolvedValue([
      makePermission({ code: 'settings:read' }),
      makePermission({ code: 'settings:write' })
    ]);
    prismaMock.integrationSetting.findMany.mockResolvedValue([
      makeIntegrationSetting({
        id: 'integration-1',
        code: 'fiscal_api',
        credentials: { apiKey: 'abc123' }
      })
    ]);
    prismaMock.integrationSetting.findUnique.mockResolvedValue(makeIntegrationSetting({ id: 'integration-1' }));

    const module = await Test.createTestingModule({
      providers: [
        SettingsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditService, useValue: auditServiceMock }
      ]
    }).compile();

    service = module.get(SettingsService);
  });

  describe('getOverview', () => {
    it('deve retornar configuracoes consolidadas com valores sensiveis mascarados', async () => {
      prismaMock.companySetting.findFirst.mockResolvedValue(
        makeCompanySetting({ legalName: 'Empresa Teste LTDA', taxId: '11.222.333/0001-44' })
      );
      prismaMock.platformSetting.findMany.mockResolvedValue([
        makePlatformSetting({
          section: 'security',
          key: 'jwtSecret',
          value: 'super-secret-value',
          isSensitive: true
        })
      ]);

      const overview = await service.getOverview();

      expect(overview.company?.legalName).toBe('Empresa Teste LTDA');
      expect(overview.platformSettings[0].value).toBe('su****ue');
      expect(overview.referenceDataTypes[0].itemCount).toBe(1);
      expect(overview.referenceData[0]).toEqual(
        expect.objectContaining({
          typeCode: 'service_order_status',
          typeName: 'Status de Ordem de Servico'
        })
      );
      expect(overview.integrations[0]).toEqual(
        expect.objectContaining({
          credentials: null,
          credentialsMasked: '********'
        })
      );
    });
  });

  describe('updateSettings', () => {
    it('deve bloquear alteracao critica sem motivo', async () => {
      await expect(
        service.updateSettings(
          {
            platformSettings: [{ section: 'general', key: 'platformName', value: 'Nova marca' }]
          } as any,
          actor
        )
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('deve rejeitar CNPJ da empresa invalido', async () => {
      await expect(
        service.updateSettings(
          {
            company: {
              taxId: '123'
            }
          } as any,
          actor
        )
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('deve persistir alteracoes e registrar auditoria', async () => {
      const overviewSpy = jest.spyOn(service, 'getOverview').mockResolvedValue({ ok: true } as any);

      prismaMock.companySetting.findFirst.mockResolvedValue(makeCompanySetting());
      prismaMock.platformSetting.findUnique.mockResolvedValue(makePlatformSetting());
      prismaMock.companySetting.upsert.mockResolvedValue(makeCompanySetting({ legalName: 'Nova empresa' }));
      prismaMock.platformSetting.upsert.mockResolvedValue(
        makePlatformSetting({
          section: 'general',
          key: 'defaultLanguage',
          value: 'en-US'
        })
      );

      const result = await service.updateSettings(
        {
          reason: 'Ajuste operacional',
          company: {
            legalName: 'Nova empresa'
          },
          platformSettings: [
            {
              section: 'general',
              key: 'defaultLanguage',
              value: 'en-US'
            }
          ]
        } as any,
        actor
      );

      expect(prismaMock.companySetting.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { key: 'primary' },
          update: expect.objectContaining({ legalName: 'Nova empresa' })
        })
      );
      expect(prismaMock.platformSetting.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { section_key: { section: 'general', key: 'defaultLanguage' } },
          update: expect.objectContaining({ value: 'en-US' })
        })
      );
      expect(auditServiceMock.register).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'SETTINGS_UPDATED',
          resource: 'settings',
          actorId: actor.sub,
          severity: 'INFO'
        })
      );
      expect(overviewSpy).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ ok: true });
    });
  });

  describe('restoreDefaults', () => {
    it('deve exigir motivo para restauracao', async () => {
      await expect(service.restoreDefaults(actor)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('deve restaurar configuracoes padrao e auditar a operacao', async () => {
      const overviewSpy = jest.spyOn(service, 'getOverview').mockResolvedValue({ restored: true } as any);

      await service.restoreDefaults(actor, 'Reset de configuracoes');

      expect(prismaMock.platformSetting.upsert).toHaveBeenCalled();
      expect(prismaMock.companySetting.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { key: 'primary' }
        })
      );
      expect(prismaMock.integrationSetting.upsert).toHaveBeenCalled();
      expect(auditServiceMock.register).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'SETTINGS_RESET',
          resource: 'settings',
          actorId: actor.sub,
          severity: 'ERROR'
        })
      );
      expect(overviewSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('reference data types', () => {
    it('deve criar um tipo de referencia e auditar', async () => {
      prismaMock.referenceDataType.findUnique.mockResolvedValue(null);
      prismaMock.referenceDataType.create.mockResolvedValue(
        makeReferenceDataType({
          id: 'type-1',
          code: 'status-de-motoristas',
          name: 'Status de motoristas'
        })
      );

      const created = await service.createReferenceDataType(
        {
          name: 'Status de motoristas',
          code: 'Status de motoristas',
          module: 'Motoristas'
        },
        actor
      );

      expect(created.code).toBe('status-de-motoristas');
      expect(prismaMock.referenceDataType.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            code: 'status-de-motoristas',
            name: 'Status de motoristas',
            module: 'Motoristas'
          })
        })
      );
      expect(auditServiceMock.register).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'REFERENCE_DATA_TYPE_CREATED',
          resource: 'settings',
          resourceId: 'type-1',
          actorId: actor.sub
        })
      );
    });

    it('deve impedir cadastro duplicado de tipo de referencia', async () => {
      prismaMock.referenceDataType.findUnique.mockResolvedValue(
        makeReferenceDataType({ code: 'drivers_status', name: 'Status de motoristas' })
      );

      await expect(
        service.createReferenceDataType(
          {
            name: 'Status de motoristas'
          },
          actor
        )
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('deve atualizar tipo de referencia existente', async () => {
      prismaMock.referenceDataType.findUnique
        .mockResolvedValueOnce(makeReferenceDataType({ id: 'type-1', code: 'drivers_status', name: 'Status antigo' }))
        .mockResolvedValueOnce(null);
      prismaMock.referenceDataType.update.mockResolvedValue(
        makeReferenceDataType({ id: 'type-1', code: 'drivers-status', name: 'Status novo' })
      );

      const updated = await service.updateReferenceDataType(
        'type-1',
        {
          name: 'Status novo',
          code: 'Drivers Status'
        },
        actor
      );

      expect(updated.name).toBe('Status novo');
      expect(prismaMock.referenceDataType.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'type-1' },
          data: expect.objectContaining({
            code: 'drivers-status',
            name: 'Status novo'
          })
        })
      );
      expect(auditServiceMock.register).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'REFERENCE_DATA_TYPE_UPDATED',
          resourceId: 'type-1'
        })
      );
    });

    it('deve lançar erro quando o tipo nao existir', async () => {
      prismaMock.referenceDataType.findUnique.mockResolvedValue(null);

      await expect(
        service.updateReferenceDataType(
          'type-404',
          {
            name: 'Inexistente'
          },
          actor
        )
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('reference data', () => {
    it('deve listar dados de referencia com paginação', async () => {
      prismaMock.$transaction.mockResolvedValue([
        [
          makeReferenceData(
            {
              id: 'ref-1',
              typeId: 'type-service-order',
              code: 'aberta',
              name: 'Aberta',
              module: 'Ordem de Servico',
              displayOrder: 0
            },
            makeReferenceDataType({
              id: 'type-service-order',
              code: 'service_order_status',
              name: 'Status de Ordem de Servico'
            })
          )
        ],
        1
      ]);

      const result = await service.listReferenceData({
        page: 1,
        limit: 10
      } as any);

      expect(result.meta).toEqual({
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1
      });
      expect(result.items[0]).toEqual(
        expect.objectContaining({
          code: 'aberta',
          typeCode: 'service_order_status',
          typeName: 'Status de Ordem de Servico'
        })
      );
    });

    it('deve criar dados de referencia e evitar duplicidade', async () => {
      prismaMock.referenceDataType.findUnique.mockResolvedValue(
        makeReferenceDataType({
          id: 'type-1',
          code: 'service_order_status',
          name: 'Status de Ordem de Servico'
        })
      );
      prismaMock.referenceData.findUnique.mockResolvedValue(null);
      prismaMock.referenceData.create.mockResolvedValue(
        makeReferenceData(
          {
            id: 'ref-1',
            typeId: 'type-1',
            code: 'em-andamento',
            name: 'Em andamento',
            module: 'Ordem de Servico'
          },
          makeReferenceDataType({
            id: 'type-1',
            code: 'service_order_status',
            name: 'Status de Ordem de Servico'
          })
        )
      );

      const created = await service.createReferenceData(
        {
          typeCode: 'service_order_status',
          name: 'Em andamento',
          code: 'Em andamento',
          module: 'Ordem de Servico'
        },
        actor
      );

      expect(created.code).toBe('em-andamento');
      expect(auditServiceMock.register).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'REFERENCE_DATA_CREATED',
          actorId: actor.sub
        })
      );
    });
  });

  describe('access control', () => {
    it('deve rejeitar permissoes invalidas', async () => {
      prismaMock.role.findUnique.mockResolvedValue(
        {
          ...makeRole({ id: 'role-1', name: 'OPERATIONS_MANAGER' }),
          rolePermissions: [
            {
              permission: makePermission({ code: 'clients:read' })
            }
          ]
        }
      );
      prismaMock.permission.findMany.mockResolvedValue([
        makePermission({ id: 'perm-1', code: 'clients:read' })
      ]);

      await expect(
        service.updateRolePermissions(
          'role-1',
          {
            permissionCodes: ['clients:read', 'invalid:permission']
          } as any,
          actor
        )
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('deve atualizar permissoes do perfil', async () => {
      prismaMock.role.findUnique.mockResolvedValue(
        {
          ...makeRole({ id: 'role-1', name: 'OPERATIONS_MANAGER' }),
          rolePermissions: [
            {
              permission: makePermission({ code: 'clients:read' })
            }
          ]
        }
      );
      prismaMock.permission.findMany.mockResolvedValue([
        makePermission({ id: 'perm-1', code: 'clients:read' }),
        makePermission({ id: 'perm-2', code: 'settings:read' })
      ]);

      const result = await service.updateRolePermissions(
        'role-1',
        {
          permissionCodes: ['clients:read', 'settings:read'],
          reason: 'Revisao de acesso'
        },
        actor
      );

      expect(prismaMock.rolePermission.deleteMany).toHaveBeenCalledWith({ where: { roleId: 'role-1' } });
      expect(prismaMock.rolePermission.createMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: [
            { roleId: 'role-1', permissionId: 'perm-1' },
            { roleId: 'role-1', permissionId: 'perm-2' }
          ]
        })
      );
      expect(result.permissions).toEqual(['clients:read', 'settings:read']);
      expect(auditServiceMock.register).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'ROLE_PERMISSIONS_UPDATED',
          severity: 'ERROR'
        })
      );
    });
  });

  describe('integrations', () => {
    it('deve mascarar credenciais ao listar integracoes', async () => {
      const integrations = await service.listIntegrations();

      expect(integrations[0]).toEqual(
        expect.objectContaining({
          credentials: null,
          credentialsMasked: '********'
        })
      );
    });

    it('deve atualizar integracao e ocultar credenciais retornadas', async () => {
      prismaMock.integrationSetting.findUnique.mockResolvedValue(
        makeIntegrationSetting({
          id: 'integration-1',
          code: 'fiscal_api',
          credentials: { apiKey: 'old-secret' }
        })
      );
      prismaMock.integrationSetting.update.mockResolvedValue(
        makeIntegrationSetting({
          id: 'integration-1',
          code: 'fiscal_api',
          endpointUrl: 'https://example.test',
          credentials: { apiKey: 'new-secret' }
        })
      );

      const updated = await service.updateIntegration(
        'integration-1',
        {
          endpointUrl: 'https://example.test',
          credentials: {
            apiKey: 'new-secret'
          }
        } as any,
        actor
      );

      expect(prismaMock.integrationSetting.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'integration-1' },
          data: expect.objectContaining({
            endpointUrl: 'https://example.test'
          })
        })
      );
      expect(updated).toEqual(
        expect.objectContaining({
          credentials: null,
          credentialsMasked: '********'
        })
      );
      expect(auditServiceMock.register).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'INTEGRATION_UPDATED',
          resourceId: 'integration-1'
        })
      );
    });

    it('deve testar integracao sem endpoint como inativa', async () => {
      prismaMock.integrationSetting.findUnique.mockResolvedValue(
        makeIntegrationSetting({
          id: 'integration-1',
          endpointUrl: null
        })
      );

      const result = await service.testIntegration('integration-1', actor);

      expect(result).toEqual(
        expect.objectContaining({
          status: 'INATIVA',
          message: 'Endpoint nao configurado.'
        })
      );
      expect(prismaMock.integrationSetting.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'integration-1' },
          data: expect.objectContaining({
            lastTestStatus: 'INATIVA',
            status: 'INATIVA'
          })
        })
      );
      expect(auditServiceMock.register).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'INTEGRATION_TESTED',
          severity: 'ERROR'
        })
      );
    });

    it('deve testar integracao com sucesso quando o endpoint responde ok', async () => {
      prismaMock.integrationSetting.findUnique.mockResolvedValue(
        makeIntegrationSetting({
          id: 'integration-1',
          endpointUrl: 'https://example.test/health'
        })
      );
      const fetchSpy = jest.spyOn(globalThis, 'fetch' as any).mockResolvedValue({
        ok: true,
        status: 200
      } as Response);

      const result = await service.testIntegration('integration-1', actor);

      expect(fetchSpy).toHaveBeenCalledWith('https://example.test/health', expect.any(Object));
      expect(result.status).toBe('ATIVA');
      expect(prismaMock.integrationSetting.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            lastTestStatus: 'ATIVA',
            lastError: null,
            status: 'ATIVA'
          })
        })
      );
      fetchSpy.mockRestore();
    });

    it('deve rejeitar integracao inexistente', async () => {
      prismaMock.integrationSetting.findUnique.mockResolvedValue(null);

      await expect(service.testIntegration('missing', actor)).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
