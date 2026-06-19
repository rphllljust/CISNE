import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { InvoiceStatus, ServiceOrderStatus } from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import {
  createAuditServiceMock,
  createPrismaServiceMock,
  createTestActor
} from '../../../../test/service-test-kit';
import { AuditService } from '../../../audit/application/services/audit.service';
import { EmailService } from '../../../auth/application/services/email.service';

import { InvoicesService } from './invoices.service';

describe('InvoicesService', () => {
  let service: InvoicesService;

  const prismaMock: any = createPrismaServiceMock();
  const auditServiceMock = createAuditServiceMock();
  const emailServiceMock = {
    send: jest.fn()
  };

  const buildInvoice = (overrides: Record<string, unknown> = {}) => ({
    id: 'invoice-1',
    invoiceNumber: 123,
    series: 'NFS',
    status: InvoiceStatus.ISSUED,
    serviceOrderId: 'so-1',
    clientId: 'client-1',
    contractId: null,
    issueDate: new Date('2026-06-14T12:00:00Z'),
    dueDate: null,
    description: 'Fatura teste',
    grossAmount: 1000,
    discountAmount: 100,
    taxAmount: 50,
    netAmount: 950,
    externalReference: null,
    canceledAt: null,
    cancellationReason: null,
    createdById: 'user-1',
    issuedById: 'user-1',
    createdAt: new Date('2026-06-14T12:00:00Z'),
    updatedAt: new Date('2026-06-14T12:00:00Z'),
    client: {
      id: 'client-1',
      name: 'Cliente 1',
      taxId: '12345678900',
      email: 'cliente@test.local'
    },
    contract: null,
    serviceOrder: {
      id: 'so-1',
      orderNumber: 42,
      title: 'OS teste',
      status: ServiceOrderStatus.COMPLETED,
      completedAt: new Date('2026-06-14T11:00:00Z')
    },
    nfse: null,
    attachments: [],
    ...overrides
  });

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.invoice = {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
      groupBy: jest.fn(),
      update: jest.fn()
    };
    prismaMock.serviceOrder = {
      findFirst: jest.fn(),
      findMany: jest.fn()
    };
    prismaMock.attachment = {
      findMany: jest.fn(),
      create: jest.fn()
    };
    prismaMock.client = {
      findMany: jest.fn()
    };
    prismaMock.$transaction = jest.fn();

    prismaMock.invoice.findUnique.mockResolvedValue(null);
    prismaMock.serviceOrder.findFirst.mockResolvedValue({
      id: 'so-1',
      orderNumber: 42,
      status: ServiceOrderStatus.COMPLETED,
      estimatedValue: 1000,
      clientId: 'client-1',
      contractId: null
    });
    prismaMock.invoice.create.mockResolvedValue(buildInvoice());
    prismaMock.invoice.findMany.mockResolvedValue([buildInvoice()]);
    prismaMock.invoice.count.mockResolvedValue(1);
    prismaMock.$transaction.mockResolvedValue([[buildInvoice()], 1]);
    prismaMock.invoice.aggregate.mockResolvedValue({
      _count: { _all: 1 },
      _sum: {
        grossAmount: 1000,
        discountAmount: 100,
        taxAmount: 50,
        netAmount: 950
      }
    });
    prismaMock.invoice.groupBy.mockResolvedValue([{ status: InvoiceStatus.ISSUED, _count: { _all: 1 } }]);
    prismaMock.client.findMany.mockResolvedValue([{ id: 'client-1', name: 'Cliente 1' }]);
    prismaMock.serviceOrder.findMany.mockResolvedValue([{ id: 'so-1', orderNumber: 42, title: 'OS teste' }]);
    prismaMock.attachment.findMany.mockResolvedValue([]);
    prismaMock.invoice.update.mockResolvedValue(buildInvoice({ status: InvoiceStatus.CANCELED }));

    const module = await Test.createTestingModule({
      providers: [
        InvoicesService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditService, useValue: auditServiceMock },
        { provide: EmailService, useValue: emailServiceMock }
      ]
    }).compile();

    service = module.get(InvoicesService);
  });

  it('deve emitir nota fiscal para OS concluída', async () => {
    const result = await service.emit(
      {
        serviceOrderId: 'so-1',
        grossAmount: 1000,
        discountAmount: 100,
        taxAmount: 50,
        series: 'NFS'
      } as any,
      createTestActor({ sub: 'issuer-1' })
    );

    expect(result).toEqual(
      expect.objectContaining({
        id: 'invoice-1',
        status: InvoiceStatus.ISSUED,
        grossAmount: 1000,
        netAmount: 950
      })
    );
    expect(prismaMock.invoice.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          serviceOrderId: 'so-1',
          issuedById: 'issuer-1',
          createdById: 'issuer-1'
        })
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'INVOICE_ISSUED',
        resourceId: 'invoice-1'
      })
    );
  });

  it('deve listar notas com paginação e mapear o total', async () => {
    prismaMock.$transaction.mockResolvedValueOnce([[buildInvoice()], 1]);

    const result = await service.findAll({
      page: 1,
      limit: 10,
      sort: 'invoiceNumber:desc'
    } as any);

    expect(result.meta).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1
    });
    expect(result.items[0]).toEqual(
      expect.objectContaining({
        id: 'invoice-1',
        displayNumber: 'NFS-123',
        attachmentCount: 0
      })
    );
  });

  it('deve cancelar nota existente', async () => {
    prismaMock.invoice.findUnique.mockResolvedValueOnce({
      id: 'invoice-1',
      status: InvoiceStatus.ISSUED
    });

    const result = await service.cancel(
      'invoice-1',
      { reason: 'erro de emissão' } as any,
      createTestActor({ sub: 'canceler-1' })
    );

    expect(result).toEqual(
      expect.objectContaining({
        id: 'invoice-1',
        status: InvoiceStatus.CANCELED
      })
    );
    expect(prismaMock.invoice.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'invoice-1' },
        data: expect.objectContaining({
          status: InvoiceStatus.CANCELED,
          cancellationReason: 'erro de emissão'
        })
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'INVOICE_CANCELED',
        resourceId: 'invoice-1'
      })
    );
  });

  it('deve bloquear emissão quando a OS já tiver nota', async () => {
    prismaMock.invoice.findUnique.mockResolvedValueOnce({
      id: 'invoice-1',
      invoiceNumber: 123,
      status: InvoiceStatus.ISSUED
    });

    await expect(
      service.emit(
        {
          serviceOrderId: 'so-1',
          grossAmount: 1000
        } as any,
        createTestActor()
      )
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('deve rejeitar cancelamento de nota inexistente', async () => {
    prismaMock.invoice.findUnique.mockResolvedValueOnce(null);

    await expect(service.cancel('missing', { reason: 'x' } as any, createTestActor())).rejects.toBeInstanceOf(
      NotFoundException
    );
  });

  it('deve rejeitar emissão para OS não concluída', async () => {
    prismaMock.serviceOrder.findFirst.mockResolvedValueOnce({
      id: 'so-1',
      orderNumber: 42,
      status: ServiceOrderStatus.OPEN,
      estimatedValue: 1000,
      clientId: 'client-1',
      contractId: null
    });

    await expect(
      service.emit(
        {
          serviceOrderId: 'so-1',
          grossAmount: 1000
        } as any,
        createTestActor()
      )
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
