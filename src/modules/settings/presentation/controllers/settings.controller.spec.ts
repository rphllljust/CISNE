import { Test } from '@nestjs/testing';

import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import { SettingsService } from '../../application/services/settings.service';

import { SettingsController } from './settings.controller';

describe('SettingsController', () => {
  let controller: SettingsController;

  const serviceMock = {
    getOverview: jest.fn(),
    exportSettings: jest.fn(),
    updateSettings: jest.fn(),
    restoreDefaults: jest.fn(),
    listReferenceDataTypes: jest.fn(),
    createReferenceDataType: jest.fn(),
    updateReferenceDataType: jest.fn(),
    listReferenceData: jest.fn(),
    createReferenceData: jest.fn(),
    updateReferenceData: jest.fn(),
    getAccessControl: jest.fn(),
    updateRolePermissions: jest.fn(),
    listIntegrations: jest.fn(),
    updateIntegration: jest.fn(),
    testIntegration: jest.fn()
  };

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

    const module = await Test.createTestingModule({
      controllers: [SettingsController],
      providers: [{ provide: SettingsService, useValue: serviceMock }]
    }).compile();

    controller = module.get(SettingsController);
  });

  it('deve delegar a visao consolidada das configuracoes', async () => {
    serviceMock.getOverview.mockResolvedValue({ ok: true });

    const result = await controller.getOverview();

    expect(result).toEqual({ ok: true });
    expect(serviceMock.getOverview).toHaveBeenCalledTimes(1);
  });

  it('deve repassar alteracoes com o usuario autenticado', async () => {
    serviceMock.updateSettings.mockResolvedValue({ updated: true });

    await controller.updateSettings(
      {
        reason: 'Ajuste operacional',
        platformSettings: [{ section: 'general', key: 'defaultLanguage', value: 'en-US' }]
      } as any,
      actor
    );

    expect(serviceMock.updateSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: 'Ajuste operacional'
      }),
      actor
    );
  });

  it('deve delegar restauracao padrao com o motivo informado', async () => {
    serviceMock.restoreDefaults.mockResolvedValue({ restored: true });

    await controller.restoreDefaults('Reset operacional', actor);

    expect(serviceMock.restoreDefaults).toHaveBeenCalledWith(actor, 'Reset operacional');
  });

  it('deve atualizar permissoes de um perfil', async () => {
    serviceMock.updateRolePermissions.mockResolvedValue({
      roleId: 'role-1',
      permissions: ['clients:read']
    });

    await controller.updateRolePermissions(
      'role-1',
      {
        permissionCodes: ['clients:read'],
        reason: 'Revisao de acesso'
      },
      actor
    );

    expect(serviceMock.updateRolePermissions).toHaveBeenCalledWith(
      'role-1',
      expect.objectContaining({
        permissionCodes: ['clients:read'],
        reason: 'Revisao de acesso'
      }),
      actor
    );
  });

  it('deve testar integracoes delegando para o service', async () => {
    serviceMock.testIntegration.mockResolvedValue({
      id: 'integration-1',
      status: 'ATIVA',
      message: 'Conexao testada com sucesso.'
    });

    const result = await controller.testIntegration('integration-1', actor);

    expect(result).toEqual(
      expect.objectContaining({
        status: 'ATIVA'
      })
    );
    expect(serviceMock.testIntegration).toHaveBeenCalledWith('integration-1', actor);
  });
});
