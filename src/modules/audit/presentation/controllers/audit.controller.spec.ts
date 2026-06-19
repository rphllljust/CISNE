import { createControllerTestModule } from '../../../../test/controller-test-kit';
import { AuditService } from '../../application/services/audit.service';

import { AuditController } from './audit.controller';

describe('AuditController', () => {
  let controller: AuditController;

  const auditServiceMock = {
    findAuditLogs: jest.fn(),
    summarizeAuditLogs: jest.fn(),
    exportAuditLogsCsv: jest.fn(),
    findLoginHistory: jest.fn(),
    findAuditLogById: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await createControllerTestModule({
      controllers: [AuditController],
      providers: [{ provide: AuditService, useValue: auditServiceMock }]
    });

    controller = module.get(AuditController);
  });

  it('deve delegar listagem de logs de auditoria', async () => {
    auditServiceMock.findAuditLogs.mockResolvedValue({ items: [], meta: { total: 0 } });

    const result = await controller.findAuditLogs({ page: 1, limit: 10 } as any);

    expect(auditServiceMock.findAuditLogs).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 10 })
    );
    expect(result).toEqual({ items: [], meta: { total: 0 } });
  });

  it('deve delegar exportacao CSV', async () => {
    auditServiceMock.exportAuditLogsCsv.mockResolvedValue('csv');

    const result = await controller.exportAuditLogsCsv({ search: 'login' } as any);

    expect(auditServiceMock.exportAuditLogsCsv).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'login' })
    );
    expect(result).toBe('csv');
  });

  it('deve delegar detalhe por id', async () => {
    auditServiceMock.findAuditLogById.mockResolvedValue({ id: 'log-1' });

    const result = await controller.findAuditLogById('log-1');

    expect(auditServiceMock.findAuditLogById).toHaveBeenCalledWith('log-1');
    expect(result).toEqual({ id: 'log-1' });
  });
});
