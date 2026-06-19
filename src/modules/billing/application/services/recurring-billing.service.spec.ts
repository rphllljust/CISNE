import { Test } from '@nestjs/testing';

jest.mock('@/infrastructure/prisma/prisma.service', () => ({
  PrismaService: class PrismaService {}
}), { virtual: true });

jest.mock('@/modules/audit/application/services/audit.service', () => ({
  AuditService: class AuditService {}
}), { virtual: true });

jest.mock('@/modules/nfse/application/services/nfse.service', () => ({
  NfseService: class NfseService {}
}), { virtual: true });

import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { createAuditServiceMock, createPrismaServiceMock } from '../../../../test/service-test-kit';
import { AuditService } from '@/modules/audit/application/services/audit.service';
import { NfseService } from '@/modules/nfse/application/services/nfse.service';

import { RecurringBillingService } from './recurring-billing.service';

describe('RecurringBillingService', () => {
  let service: RecurringBillingService;

  const prismaMock: any = createPrismaServiceMock();
  const auditServiceMock = createAuditServiceMock();
  const nfseServiceMock = {
    emitirNfseComSo: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-06-14T12:00:00Z'));

    prismaMock.user = {
      upsert: jest.fn().mockResolvedValue({ id: 'system-user-1' })
    };
    prismaMock.contract = {
      findMany: jest.fn(),
      update: jest.fn()
    };
    prismaMock.serviceOrder = {
      create: jest.fn()
    };
    prismaMock.invoice = {
      create: jest.fn()
    };

    prismaMock.contract.findMany.mockResolvedValue([
      {
        id: 'contract-1',
        code: 'CTR-001',
        title: 'Contrato Mensal',
        clientId: 'client-1',
        serviceTypeId: 'service-type-1',
        monthlyValue: 1500,
        generateNfse: true,
        billingFrequency: 'MONTHLY',
        billingDayOfMonth: 10,
        billingMonth: null,
        client: { id: 'client-1', name: 'Cliente 1' }
      }
    ]);
    prismaMock.serviceOrder.create.mockResolvedValue({ id: 'so-1' });
    prismaMock.invoice.create.mockResolvedValue({ id: 'invoice-1' });
    prismaMock.contract.update.mockResolvedValue({ id: 'contract-1' });
    nfseServiceMock.emitirNfseComSo.mockResolvedValue({ numero: 'NFSE-1' });

    const module = await Test.createTestingModule({
      providers: [
        RecurringBillingService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: NfseService, useValue: nfseServiceMock },
        { provide: AuditService, useValue: auditServiceMock }
      ]
    }).compile();

    service = module.get(RecurringBillingService);
    await Promise.resolve();
    await Promise.resolve();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('deve faturar contrato recorrente, emitir NFS-e e auditar', async () => {
    await service.processarFaturamentosRecorrentes();

    expect(prismaMock.contract.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'ACTIVE',
          nextBillingDate: expect.objectContaining({ lte: expect.any(Date) }),
          endDate: expect.objectContaining({ gt: expect.any(Date) })
        })
      })
    );
    expect(prismaMock.serviceOrder.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          clientId: 'client-1',
          createdById: 'system-user-1',
          title: 'Faturamento Recorrente - Contrato Mensal'
        })
      })
    );
    expect(nfseServiceMock.emitirNfseComSo).toHaveBeenCalledWith(
      'so-1',
      'invoice-1',
      expect.objectContaining({ sub: 'system-user-1' })
    );
    expect(prismaMock.contract.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'contract-1' },
        data: expect.objectContaining({
          lastBilledAt: expect.any(Date),
          nextBillingDate: expect.any(Date)
        })
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: 'system-user-1',
        action: 'CONTRATO_FATURADO',
        resourceId: 'contract-1'
      })
    );
  });

  it('deve continuar o faturamento mesmo se a emissão de NFS-e falhar', async () => {
    nfseServiceMock.emitirNfseComSo.mockRejectedValueOnce(new Error('falha nfse'));

    await expect(service.processarFaturamentosRecorrentes()).resolves.toBeUndefined();

    expect(prismaMock.contract.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'contract-1' }
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        resourceId: 'contract-1'
      })
    );
  });
});
