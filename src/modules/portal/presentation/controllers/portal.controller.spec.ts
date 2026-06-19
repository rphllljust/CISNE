import { createControllerTestModule } from '../../../../test/controller-test-kit';
import { PortalService } from '../../application/services/portal.service';

import { PortalController } from './portal.controller';

describe('PortalController', () => {
  let controller: PortalController;

  const portalServiceMock = {
    openTicket: jest.fn(),
    trackTicket: jest.fn(),
    listPublicArticles: jest.fn(),
    getPublicArticle: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await createControllerTestModule({
      controllers: [PortalController],
      providers: [{ provide: PortalService, useValue: portalServiceMock }]
    });

    controller = module.get(PortalController);
  });

  it('deve abrir chamado publico', async () => {
    portalServiceMock.openTicket.mockResolvedValue({ trackingCode: 'OS-1' });

    const result = await controller.openTicket({
      requesterName: 'Joao',
      requesterEmail: 'joao@example.com'
    } as any);

    expect(portalServiceMock.openTicket).toHaveBeenCalledWith(
      expect.objectContaining({ requesterEmail: 'joao@example.com' })
    );
    expect(result).toEqual({ trackingCode: 'OS-1' });
  });

  it('deve rastrear chamado publico', async () => {
    portalServiceMock.trackTicket.mockResolvedValue({ trackingCode: 'OS-1' });

    const result = await controller.trackTicket('OS-1', { email: 'joao@example.com' } as any);

    expect(portalServiceMock.trackTicket).toHaveBeenCalledWith('OS-1', 'joao@example.com');
    expect(result).toEqual({ trackingCode: 'OS-1' });
  });

  it('deve listar artigos publicos', async () => {
    portalServiceMock.listPublicArticles.mockResolvedValue({ items: [] });

    const result = await controller.listPublicArticles({ search: 'portal' } as any);

    expect(portalServiceMock.listPublicArticles).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'portal' })
    );
    expect(result).toEqual({ items: [] });
  });
});
