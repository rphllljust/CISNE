import { createHash, randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import { dirname, resolve, sep } from 'path';

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { AttachmentCategory, InvoiceStatus, Prisma, ServiceOrderStatus } from '@prisma/client';

import { getUploadsRoot } from '../../../../common/utils/uploads-root';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../audit/application/services/audit.service';
import { EmailService } from '../../../auth/application/services/email.service';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import {
  CancelInvoiceDto,
  EmitInvoiceDto,
  ListInvoicesQueryDto,
  SendInvoiceEmailDto
} from '../dto/invoices.dto';

interface UploadableFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

interface AttachmentView {
  id: string;
  fileName: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  category: AttachmentCategory;
  checksum: string | null;
  downloadUrl: string;
  createdAt: Date;
}

interface GeneratedDocument {
  filename: string;
  mimeType: string;
  buffer: Buffer;
  storagePath: string;
  downloadUrl: string;
}

const ALLOWED_INVOICE_ATTACHMENT_MIME_TYPES = new Set([
  'application/pdf',
  'application/xml',
  'text/xml',
  'image/jpeg',
  'image/png'
]);
const MAX_INVOICE_ATTACHMENT_SIZE_BYTES = 25 * 1024 * 1024;
const UPLOADS_ROOT = getUploadsRoot();

@Injectable()
export class InvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly emailService: EmailService
  ) {}

  async emit(dto: EmitInvoiceDto, actor: JwtUserPayload): Promise<Record<string, unknown>> {
    const existing = await this.prisma.invoice.findUnique({
      where: { serviceOrderId: dto.serviceOrderId },
      select: { id: true, invoiceNumber: true, status: true }
    });
    if (existing) {
      throw new ConflictException(
        `Ja existe nota para esta OS (NF #${existing.invoiceNumber}, status ${existing.status})`
      );
    }

    const serviceOrder = await this.prisma.serviceOrder.findFirst({
      where: { id: dto.serviceOrderId, deletedAt: null },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        estimatedValue: true,
        clientId: true,
        contractId: true
      }
    });
    if (!serviceOrder) {
      throw new NotFoundException('Ordem de servico nao encontrada');
    }

    if (serviceOrder.status !== ServiceOrderStatus.COMPLETED) {
      throw new BadRequestException('A nota so pode ser emitida para OS concluida');
    }

    const grossAmount = dto.grossAmount ?? Number(serviceOrder.estimatedValue ?? 0);
    const discountAmount = dto.discountAmount ?? 0;
    const taxAmount = dto.taxAmount ?? 0;

    if (!Number.isFinite(grossAmount) || grossAmount <= 0) {
      throw new BadRequestException(
        'Valor bruto invalido. Informe grossAmount maior que zero ou estimatedValue na OS'
      );
    }
    if (!Number.isFinite(discountAmount) || discountAmount < 0) {
      throw new BadRequestException('Desconto invalido');
    }
    if (!Number.isFinite(taxAmount) || taxAmount < 0) {
      throw new BadRequestException('Tributo invalido');
    }
    if (discountAmount > grossAmount) {
      throw new BadRequestException('Desconto nao pode ser maior que o valor bruto');
    }

    const netAmount = grossAmount - discountAmount + taxAmount;
    if (!Number.isFinite(netAmount) || netAmount <= 0) {
      throw new BadRequestException('Valor liquido invalido');
    }

    const created = await this.prisma.invoice.create({
      data: {
        serviceOrderId: serviceOrder.id,
        clientId: serviceOrder.clientId,
        contractId: serviceOrder.contractId ?? null,
        issueDate: dto.issueDate ? new Date(dto.issueDate) : new Date(),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        description: dto.description ?? null,
        grossAmount,
        discountAmount,
        taxAmount,
        netAmount,
        series: dto.series?.trim() || 'NFS',
        externalReference: dto.externalReference ?? null,
        status: InvoiceStatus.ISSUED,
        createdById: actor.sub,
        issuedById: actor.sub
      },
      include: this.invoiceInclude()
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'INVOICE_ISSUED',
      actionType: 'CREATE',
      module: 'invoices',
      entityName: 'Invoice',
      entityId: created.id,
      description: `Emissão da nota ${created.invoiceNumber}`,
      resource: 'invoice',
      resourceId: created.id,
      status: 'SUCCESS',
      after: {
        invoiceNumber: created.invoiceNumber,
        status: created.status,
        grossAmount: grossAmount,
        discountAmount: discountAmount,
        taxAmount: taxAmount,
        netAmount: netAmount,
        serviceOrderId: created.serviceOrderId,
        serviceOrderNumber: created.serviceOrder?.orderNumber
      },
      metadata: {
        invoiceNumber: created.invoiceNumber,
        serviceOrderId: created.serviceOrderId,
        serviceOrderNumber: created.serviceOrder?.orderNumber
      }
    });

    return this.mapInvoice(created);
  }

  async findAll(query: ListInvoicesQueryDto): Promise<{
    items: Record<string, unknown>[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const where = this.buildInvoiceWhere(query);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.invoice.findMany({
        where,
        include: this.invoiceInclude(),
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: this.buildOrderBy(query.sort)
      }),
      this.prisma.invoice.count({ where })
    ]);

    return {
      items: items.map((item) => this.mapInvoice(item)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  }

  async summary(query: ListInvoicesQueryDto): Promise<Record<string, unknown>> {
    const where = this.buildInvoiceWhere(query);
    const period = this.buildPeriod(query);

    const [totals, statusTotals, recentInvoices, topClients] = await Promise.all([
      this.prisma.invoice.aggregate({
        where,
        _count: {
          _all: true
        },
        _sum: {
          grossAmount: true,
          discountAmount: true,
          taxAmount: true,
          netAmount: true
        }
      }),
      this.prisma.invoice.groupBy({
        by: ['status'],
        where,
        _count: {
          _all: true
        }
      }),
      this.prisma.invoice.findMany({
        where,
        include: {
          client: {
            select: {
              id: true,
              name: true,
              taxId: true,
              email: true
            }
          },
          serviceOrder: {
            select: {
              id: true,
              orderNumber: true,
              title: true,
              status: true,
              completedAt: true
            }
          }
        },
        orderBy: [{ issueDate: 'desc' }, { createdAt: 'desc' }],
        take: 8
      }),
      this.prisma.invoice.groupBy({
        by: ['clientId'],
        where,
        _count: {
          _all: true
        },
        _sum: {
          netAmount: true
        },
        orderBy: {
          _count: {
            clientId: 'desc'
          }
        },
        take: 5
      })
    ]);

    const invoiceMap = recentInvoices.map((invoice) => this.mapInvoice(invoice));
    const clientIds = topClients.map((entry) => entry.clientId);
    const clientRecords = clientIds.length
        ? await this.prisma.client.findMany({
          where: {
            id: {
              in: clientIds
            }
          },
          select: {
            id: true,
            name: true,
            email: true
          }
        })
      : [];

    const clientNameById = new Map(clientRecords.map((client) => [client.id, client.name]));
    const statusMap = new Map(statusTotals.map((item) => [item.status, item._count._all]));
    const totalCount = totals._count._all;
    const gross = this.toNumber(totals._sum.grossAmount ?? 0);
    const discount = this.toNumber(totals._sum.discountAmount ?? 0);
    const tax = this.toNumber(totals._sum.taxAmount ?? 0);
    const net = this.toNumber(totals._sum.netAmount ?? 0);

    return {
      period,
      totals: {
        total: totalCount,
        draft: statusMap.get(InvoiceStatus.DRAFT) ?? 0,
        issued: statusMap.get(InvoiceStatus.ISSUED) ?? 0,
        canceled: statusMap.get(InvoiceStatus.CANCELED) ?? 0,
        open: (statusMap.get(InvoiceStatus.DRAFT) ?? 0) + (statusMap.get(InvoiceStatus.ISSUED) ?? 0),
        gross,
        discount,
        tax,
        net
      },
      recentInvoices: invoiceMap,
      topClients: topClients.map((entry) => ({
        clientId: entry.clientId,
        clientName: clientNameById.get(entry.clientId) ?? 'Cliente nao informado',
        total: entry._count._all,
        netAmount: this.toNumber(entry._sum.netAmount ?? 0)
      }))
    };
  }

  async reports(query: ListInvoicesQueryDto): Promise<Record<string, unknown>> {
    const summary = await this.summary(query);
    const where = this.buildInvoiceWhere(query);

    const [serviceOrderRows, monthlyRows] = await Promise.all([
      this.prisma.invoice.groupBy({
        by: ['serviceOrderId'],
        where,
        _count: {
          _all: true
        },
        _sum: {
          netAmount: true
        },
        orderBy: {
          _count: {
            serviceOrderId: 'desc'
          }
        },
        take: 10
      }),
      this.prisma.invoice.findMany({
        where,
        select: {
          issueDate: true,
          grossAmount: true,
          discountAmount: true,
          taxAmount: true,
          netAmount: true,
          status: true
        },
        orderBy: [{ issueDate: 'asc' }, { createdAt: 'asc' }]
      })
    ]);

    const serviceOrderIds = serviceOrderRows.map((entry) => entry.serviceOrderId);
    const serviceOrders = serviceOrderIds.length
      ? await this.prisma.serviceOrder.findMany({
          where: {
            id: {
              in: serviceOrderIds
            }
          },
          select: {
            id: true,
            orderNumber: true,
            title: true
          }
        })
      : [];

    const serviceOrderById = new Map(serviceOrders.map((item) => [item.id, item]));
    const monthlyMap = new Map<
      string,
      { month: string; total: number; gross: number; discount: number; tax: number; net: number }
    >();

    for (const row of monthlyRows) {
      const month = row.issueDate.toISOString().slice(0, 7);
      const current =
        monthlyMap.get(month) ??
        {
          month,
          total: 0,
          gross: 0,
          discount: 0,
          tax: 0,
          net: 0
        };

      current.total += 1;
      current.gross += this.toNumber(row.grossAmount);
      current.discount += this.toNumber(row.discountAmount);
      current.tax += this.toNumber(row.taxAmount);
      current.net += this.toNumber(row.netAmount);
      monthlyMap.set(month, current);
    }

    const monthlySeries = [...monthlyMap.values()].sort((a, b) => a.month.localeCompare(b.month));

    return {
      summary,
      topServiceOrders: serviceOrderRows.map((entry) => {
        const serviceOrder = serviceOrderById.get(entry.serviceOrderId);
        return {
          serviceOrderId: entry.serviceOrderId,
          orderNumber: serviceOrder?.orderNumber ?? null,
          title: serviceOrder?.title ?? 'OS nao encontrada',
          total: entry._count._all,
          netAmount: this.toNumber(entry._sum.netAmount ?? 0)
        };
      }),
      monthlySeries
    };
  }

  async findById(id: string): Promise<Record<string, unknown>> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: this.invoiceInclude()
    });

    if (!invoice) {
      throw new NotFoundException('Nota nao encontrada');
    }

    return this.mapInvoice(invoice);
  }

  async cancel(id: string, dto: CancelInvoiceDto, actor: JwtUserPayload): Promise<Record<string, unknown>> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      select: {
        id: true,
        status: true
      }
    });

    if (!invoice) {
      throw new NotFoundException('Nota nao encontrada');
    }

    if (invoice.status === InvoiceStatus.CANCELED) {
      throw new BadRequestException('Nota ja cancelada');
    }

    const canceled = await this.prisma.invoice.update({
      where: { id },
      data: {
        status: InvoiceStatus.CANCELED,
        canceledAt: new Date(),
        cancellationReason: dto.reason
      },
      include: this.invoiceInclude()
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'INVOICE_CANCELED',
      actionType: 'UPDATE',
      module: 'invoices',
      entityName: 'Invoice',
      entityId: id,
      description: `Cancelamento da nota ${id}`,
      resource: 'invoice',
      resourceId: id,
      status: 'SUCCESS',
      metadata: {
        reason: dto.reason
      }
    });

    return this.mapInvoice(canceled);
  }

  async listAttachments(id: string): Promise<{ items: AttachmentView[] }> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      select: { id: true }
    });
    if (!invoice) {
      throw new NotFoundException('Nota nao encontrada');
    }

    const attachments = await this.prisma.attachment.findMany({
      where: { invoiceId: id },
      orderBy: { createdAt: 'desc' }
    });

    return {
      items: attachments.map((attachment) => this.mapAttachment(attachment))
    };
  }

  async uploadAttachment(
    invoiceId: string,
    file: UploadableFile,
    actor: JwtUserPayload,
    category?: AttachmentCategory
  ): Promise<AttachmentView> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      select: { id: true, invoiceNumber: true, series: true }
    });
    if (!invoice) {
      throw new NotFoundException('Nota nao encontrada');
    }

    this.validateInvoiceAttachment(file);

    const storagePath = await this.writeUploadedFile(file);
    const attachment = await this.prisma.attachment.create({
      data: {
        invoiceId,
        uploaderId: actor.sub,
        fileName: file.originalname,
        originalFileName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storagePath,
        checksum: createHash('sha256').update(file.buffer).digest('hex'),
        category: category ?? AttachmentCategory.DOCUMENT
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'INVOICE_ATTACHMENT_UPLOADED',
      actionType: 'CREATE',
      module: 'invoices',
      entityName: 'InvoiceAttachment',
      entityId: attachment.id,
      description: `Upload de anexo da nota ${invoiceId}`,
      resource: 'invoice',
      resourceId: invoiceId,
      status: 'SUCCESS',
      metadata: {
        fileName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        category: category ?? AttachmentCategory.DOCUMENT
      }
    });

    return this.mapAttachment(attachment);
  }

  async generatePdf(id: string): Promise<{ buffer: Buffer; filename: string }> {
    const invoice = await this.loadInvoiceForDocument(id);
    const generated = await this.ensureGeneratedDocument(invoice, 'pdf');
    return {
      buffer: generated.buffer,
      filename: generated.filename
    };
  }

  async generateXml(id: string): Promise<{ xml: string; filename: string }> {
    const invoice = await this.loadInvoiceForDocument(id);
    const generated = await this.ensureGeneratedDocument(invoice, 'xml');
    return {
      xml: generated.buffer.toString('utf8'),
      filename: generated.filename
    };
  }

  async sendByEmail(
    id: string,
    dto: SendInvoiceEmailDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: this.invoiceInclude()
    });
    if (!invoice) {
      throw new NotFoundException('Nota nao encontrada');
    }

    const recipient = dto.to?.trim() || invoice.client?.email?.trim();
    if (!recipient) {
      throw new BadRequestException('Destinatario nao informado e cliente sem e-mail cadastrado');
    }

    const attachments: Array<{
      filename: string;
      content: Buffer;
      contentType: string;
    }> = [];

    const storedAttachments = invoice.attachments ?? [];
    for (const attachment of storedAttachments) {
      const absolutePath = this.resolveUploadPath(attachment.storagePath);
      try {
        const content = await fs.readFile(absolutePath);
        attachments.push({
          filename: attachment.originalFileName,
          content,
          contentType: attachment.mimeType
        });
      } catch {
        // Ignora anexos locais faltando para nao bloquear o envio da nota
      }
    }

    if (dto.includePdf !== false) {
      const pdf = await this.ensureGeneratedDocument(invoice, 'pdf');
      attachments.push({
        filename: pdf.filename,
        content: pdf.buffer,
        contentType: 'application/pdf'
      });
    }

    if (dto.includeXml !== false) {
      const xml = await this.ensureGeneratedDocument(invoice, 'xml');
      attachments.push({
        filename: xml.filename,
        content: xml.buffer,
        contentType: 'application/xml'
      });
    }

    const subject =
      dto.subject?.trim() ||
      `Nota fiscal ${invoice.series}-${invoice.invoiceNumber} - ${invoice.client?.name ?? 'Cliente'}`;
    const text = dto.message?.trim() || this.buildInvoiceEmailText(invoice);
    const html = this.buildInvoiceEmailHtml(invoice, text);

    const sent = await this.emailService.send({
      to: recipient,
      subject,
      text,
      html,
      attachments
    });

    if (!sent) {
      throw new BadRequestException('Falha ao enviar e-mail da nota');
    }

    await this.auditService.register({
      actorId: actor.sub,
      action: 'INVOICE_EMAIL_SENT',
      actionType: 'EXPORT',
      module: 'invoices',
      entityName: 'Invoice',
      entityId: invoice.id,
      description: `Envio de nota por e-mail ${invoice.invoiceNumber}`,
      resource: 'invoice',
      resourceId: invoice.id,
      status: 'SUCCESS',
      metadata: {
        to: recipient,
        subject,
        attachments: attachments.map((attachment) => attachment.filename)
      }
    });

    return {
      success: true,
      to: recipient,
      subject,
      attachmentCount: attachments.length
    };
  }

  private buildOrderBy(sort?: string): Prisma.InvoiceOrderByWithRelationInput {
    if (!sort) {
      return { issueDate: 'desc' };
    }

    const [field, direction] = sort.split(':');
    const allowedFields = new Set([
      'invoiceNumber',
      'issueDate',
      'createdAt',
      'updatedAt',
      'status',
      'grossAmount',
      'netAmount'
    ]);
    const safeField = allowedFields.has(field) ? field : 'issueDate';
    const safeDirection: Prisma.SortOrder = direction === 'asc' ? 'asc' : 'desc';

    return { [safeField]: safeDirection } as Prisma.InvoiceOrderByWithRelationInput;
  }

  private invoiceInclude(): Prisma.InvoiceInclude {
    return {
      client: {
        select: {
          id: true,
          name: true,
          taxId: true,
          email: true
        }
      },
      contract: {
        select: {
          id: true,
          code: true,
          title: true,
          status: true
        }
      },
      serviceOrder: {
        select: {
          id: true,
          orderNumber: true,
          title: true,
          status: true,
          completedAt: true
        }
      },
      nfse: {
        select: {
          id: true,
          numero: true,
          serie: true,
          statusNfse: true,
          xmlAssinado: true,
          urlNfse: true
        }
      },
      attachments: true
    };
  }

  private toNumber(value: Prisma.Decimal | number): number {
    return typeof value === 'number' ? value : Number(value.toString());
  }

  private mapInvoice(invoice: {
    id: string;
    invoiceNumber: number;
    series: string;
    status: InvoiceStatus;
    serviceOrderId: string;
    clientId: string;
    contractId: string | null;
    issueDate: Date;
    dueDate: Date | null;
    description: string | null;
    grossAmount: Prisma.Decimal | number;
    discountAmount: Prisma.Decimal | number;
    taxAmount: Prisma.Decimal | number;
    netAmount: Prisma.Decimal | number;
    externalReference: string | null;
    canceledAt: Date | null;
    cancellationReason: string | null;
    createdById: string | null;
    issuedById: string | null;
    createdAt: Date;
    updatedAt: Date;
    client?: { id: string; name: string; taxId: string; email: string | null } | null;
    contract?: { id: string; code: string; title: string; status: string } | null;
    serviceOrder?: {
      id: string;
      orderNumber: number;
      title: string;
      status: ServiceOrderStatus;
      completedAt: Date | null;
    } | null;
    nfse?: {
      id: string;
      numero: number | null;
      serie: string;
      statusNfse: string;
      xmlAssinado: string | null;
      urlNfse: string | null;
    } | null;
    attachments?: Array<{
      id: string;
      fileName: string;
      originalFileName: string;
      mimeType: string;
      sizeBytes: number;
      storagePath: string;
      checksum: string | null;
      category: AttachmentCategory;
      createdAt: Date;
    }>;
  }): Record<string, unknown> {
    const attachments = (invoice.attachments ?? [])
      .map((attachment) => this.mapAttachment(attachment))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return {
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      displayNumber: `${invoice.series}-${invoice.invoiceNumber}`,
      series: invoice.series,
      status: invoice.status,
      serviceOrderId: invoice.serviceOrderId,
      clientId: invoice.clientId,
      contractId: invoice.contractId,
      issueDate: invoice.issueDate,
      dueDate: invoice.dueDate,
      description: invoice.description,
      grossAmount: this.toNumber(invoice.grossAmount),
      discountAmount: this.toNumber(invoice.discountAmount),
      taxAmount: this.toNumber(invoice.taxAmount),
      netAmount: this.toNumber(invoice.netAmount),
      externalReference: invoice.externalReference,
      canceledAt: invoice.canceledAt,
      cancellationReason: invoice.cancellationReason,
      createdById: invoice.createdById,
      issuedById: invoice.issuedById,
      createdAt: invoice.createdAt,
      updatedAt: invoice.updatedAt,
      client: invoice.client ?? null,
      contract: invoice.contract ?? null,
      serviceOrder: invoice.serviceOrder ?? null,
      nfse: invoice.nfse ?? null,
      attachments,
      attachmentCount: attachments.length,
      documents: {
        pdfUrl: `/invoices/${invoice.id}/pdf`,
        xmlUrl: `/invoices/${invoice.id}/xml`
      }
    };
  }

  private buildPeriod(query: ListInvoicesQueryDto): { startDate: string | null; endDate: string | null } {
    return {
      startDate: query.issuedFrom ?? query.startDate ?? null,
      endDate: query.issuedTo ?? query.endDate ?? null
    };
  }

  private buildInvoiceWhere(query: ListInvoicesQueryDto): Prisma.InvoiceWhereInput {
    const where: Prisma.InvoiceWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.clientId ? { clientId: query.clientId } : {}),
      ...(query.serviceOrderId ? { serviceOrderId: query.serviceOrderId } : {}),
      ...(query.contractId ? { contractId: query.contractId } : {}),
      ...(query.invoiceNumber ? { invoiceNumber: query.invoiceNumber } : {}),
      ...(query.series ? { series: { contains: query.series, mode: 'insensitive' } } : {}),
      ...(query.externalReference ? { externalReference: { contains: query.externalReference, mode: 'insensitive' } } : {}),
      ...(query.documentType && query.documentType.trim().toUpperCase() !== 'NFS-E'
        ? { id: { in: [] } }
        : {}),
      ...(query.minAmount !== undefined || query.maxAmount !== undefined
        ? {
            grossAmount: {
              ...(query.minAmount !== undefined ? { gte: query.minAmount } : {}),
              ...(query.maxAmount !== undefined ? { lte: query.maxAmount } : {})
            }
          }
        : {}),
      ...((query.issuedFrom ?? query.startDate ?? query.issuedTo ?? query.endDate)
        ? {
            issueDate: {
              ...(query.issuedFrom ?? query.startDate ? { gte: new Date(query.issuedFrom ?? query.startDate ?? '') } : {}),
              ...(query.issuedTo ?? query.endDate ? { lte: new Date(query.issuedTo ?? query.endDate ?? '') } : {})
            }
          }
        : {})
    };

    if (query.financialStatus) {
      if (query.financialStatus === 'CANCELED') {
        where.status = InvoiceStatus.CANCELED;
      } else if (query.financialStatus === 'OPEN') {
        where.status = {
          in: [InvoiceStatus.DRAFT, InvoiceStatus.ISSUED]
        };
      } else {
        where.id = { in: [] };
      }
    }

    if (query.search || query.clientSearch || query.taxIdSearch || query.orderSearch) {
      const searchNumber = Number(query.search);
      const orderNumber = Number(query.orderSearch);
      const orFilters: Prisma.InvoiceWhereInput[] = [];

      const searchTerm = query.search?.trim();
      if (searchTerm) {
        orFilters.push(
          { series: { contains: searchTerm, mode: 'insensitive' } },
          { externalReference: { contains: searchTerm, mode: 'insensitive' } },
          { description: { contains: searchTerm, mode: 'insensitive' } },
          {
            serviceOrder: {
              title: { contains: searchTerm, mode: 'insensitive' }
            }
          },
          {
            client: {
              name: { contains: searchTerm, mode: 'insensitive' }
            }
          }
        );

        if (Number.isInteger(searchNumber) && searchNumber > 0) {
          orFilters.push({ invoiceNumber: searchNumber });
        }
      }

      if (query.clientSearch?.trim()) {
        orFilters.push({
          client: {
            name: { contains: query.clientSearch.trim(), mode: 'insensitive' }
          }
        });
      }

      if (query.taxIdSearch?.trim()) {
        const normalizedTaxId = query.taxIdSearch.replace(/\D/g, '');
        orFilters.push({
          client: {
            taxId: { contains: normalizedTaxId, mode: 'insensitive' }
          }
        });
      }

      if (query.orderSearch?.trim()) {
        const orderSearch = query.orderSearch.trim();
        orFilters.push(
          {
            serviceOrder: {
              title: { contains: orderSearch, mode: 'insensitive' }
            }
          }
        );

        if (Number.isInteger(orderNumber) && orderNumber > 0) {
          orFilters.push({
            serviceOrder: {
              orderNumber
            }
          });
        }
      }

      if (orFilters.length > 0) {
        where.OR = orFilters;
      }
    }

    return where;
  }

  private mapAttachment(attachment: {
    id: string;
    fileName: string;
    originalFileName: string;
    mimeType: string;
    sizeBytes: number;
    storagePath: string;
    checksum: string | null;
    category: AttachmentCategory;
    createdAt: Date;
  }): AttachmentView {
    return {
      id: attachment.id,
      fileName: attachment.fileName,
      originalFileName: attachment.originalFileName,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
      storagePath: attachment.storagePath,
      category: attachment.category,
      checksum: attachment.checksum,
      downloadUrl: this.buildAttachmentDownloadUrl(attachment.storagePath),
      createdAt: attachment.createdAt
    };
  }

  private validateInvoiceAttachment(file: UploadableFile): void {
    const normalizedMime = file.mimetype.trim().toLowerCase();
    if (!ALLOWED_INVOICE_ATTACHMENT_MIME_TYPES.has(normalizedMime)) {
      throw new BadRequestException(`Tipo de anexo nao permitido: ${file.mimetype}`);
    }
    if (file.size > MAX_INVOICE_ATTACHMENT_SIZE_BYTES) {
      throw new BadRequestException('Arquivo excede o limite de 25MB');
    }
  }

  private async loadInvoiceForDocument(id: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: this.invoiceInclude()
    });

    if (!invoice) {
      throw new NotFoundException('Nota nao encontrada');
    }

    return invoice;
  }

  private async ensureGeneratedDocument(
    invoice: Awaited<ReturnType<InvoicesService['loadInvoiceForDocument']>>,
    kind: 'pdf' | 'xml'
  ): Promise<GeneratedDocument> {
    const displayNumber = `${invoice.series}-${invoice.invoiceNumber}`;
    const filename = `${displayNumber}.${kind}`.replace(/[^\w.-]+/g, '-');
    const mimeType = kind === 'pdf' ? 'application/pdf' : 'application/xml';
    const originalFileName = filename;
    const existingAttachment = (invoice.attachments ?? []).find(
      (attachment) =>
        attachment.mimeType.toLowerCase() === mimeType &&
        attachment.originalFileName === originalFileName
    );

    if (existingAttachment) {
      try {
        const absolutePath = this.resolveUploadPath(existingAttachment.storagePath);
        const buffer = await fs.readFile(absolutePath);
        return {
          filename: existingAttachment.originalFileName,
          mimeType,
          buffer,
          storagePath: existingAttachment.storagePath,
          downloadUrl: this.buildAttachmentDownloadUrl(existingAttachment.storagePath)
        };
      } catch {
        // Se o arquivo fisico sumiu, segue para regeneracao e substituicao do anexo.
      }
    }

    const buffer =
      kind === 'pdf'
        ? this.buildInvoicePdfBuffer(invoice)
        : Buffer.from(this.buildInvoiceXml(invoice), 'utf8');
    const storagePath = await this.writeGeneratedDocument(kind, filename, buffer);
    const uploaderId = invoice.createdById ?? invoice.issuedById;
    if (!uploaderId) {
      throw new BadRequestException('Nota sem responsavel para registrar anexo gerado');
    }

    await this.prisma.attachment.create({
      data: {
        invoiceId: invoice.id,
        uploaderId,
        fileName: filename,
        originalFileName: originalFileName,
        mimeType,
        sizeBytes: buffer.length,
        storagePath,
        checksum: createHash('sha256').update(buffer).digest('hex'),
        category: AttachmentCategory.DOCUMENT,
        metadata: {
          generated: true,
          kind
        }
      }
    });

    return {
      filename,
      mimeType,
      buffer,
      storagePath,
      downloadUrl: this.buildAttachmentDownloadUrl(storagePath)
    };
  }

  private buildInvoicePdfBuffer(invoice: Awaited<ReturnType<InvoicesService['loadInvoiceForDocument']>>): Buffer {
    const displayNumber = `${invoice.series}-${invoice.invoiceNumber}`;
    const lines = [
      `Nota Fiscal ${displayNumber}`,
      `Status: ${invoice.status}`,
      `Cliente: ${invoice.client?.name ?? 'Nao informado'}`,
      `CNPJ/CPF: ${invoice.client?.taxId ?? 'Nao informado'}`,
      `OS: #${invoice.serviceOrder?.orderNumber ?? '-'} - ${invoice.serviceOrder?.title ?? '-'}`,
      `Emissao: ${this.formatDate(invoice.issueDate)}`,
      `Vencimento: ${invoice.dueDate ? this.formatDate(invoice.dueDate) : 'Nao informado'}`,
      `Valor Bruto: R$ ${this.formatCurrency(invoice.grossAmount)}`,
      `Desconto: R$ ${this.formatCurrency(invoice.discountAmount)}`,
      `Tributos: R$ ${this.formatCurrency(invoice.taxAmount)}`,
      `Valor Liquido: R$ ${this.formatCurrency(invoice.netAmount)}`,
      `Referencia: ${invoice.externalReference ?? '-'}`,
      `Descricao: ${invoice.description ?? '-'}`,
      invoice.nfse?.numero ? `NFS-e: ${invoice.nfse.serie}-${invoice.nfse.numero}` : 'NFS-e: nao vinculada'
    ];

    const contentLines = [
      'BT',
      '/F1 16 Tf',
      '50 790 Td',
      `(${this.escapePdfText(lines[0])}) Tj`
    ];

    for (const line of lines.slice(1)) {
      contentLines.push('0 -20 Td');
      contentLines.push(`(${this.escapePdfText(line)}) Tj`);
    }
    contentLines.push('ET');

    const content = contentLines.join('\n');
    return this.buildMinimalPdf(content);
  }

  private buildInvoiceXml(invoice: Awaited<ReturnType<InvoicesService['loadInvoiceForDocument']>>): string {
    if (invoice.nfse?.xmlAssinado) {
      return invoice.nfse.xmlAssinado;
    }

    const displayNumber = `${invoice.series}-${invoice.invoiceNumber}`;
    return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice>
  <Id>${this.escapeXml(invoice.id)}</Id>
  <DisplayNumber>${this.escapeXml(displayNumber)}</DisplayNumber>
  <Status>${this.escapeXml(invoice.status)}</Status>
  <Client>
    <Id>${this.escapeXml(invoice.clientId)}</Id>
    <Name>${this.escapeXml(invoice.client?.name ?? 'Nao informado')}</Name>
    <TaxId>${this.escapeXml(invoice.client?.taxId ?? 'Nao informado')}</TaxId>
    <Email>${this.escapeXml(invoice.client?.email ?? '')}</Email>
  </Client>
  <ServiceOrder>
    <Id>${this.escapeXml(invoice.serviceOrderId)}</Id>
    <Number>${invoice.serviceOrder?.orderNumber ?? ''}</Number>
    <Title>${this.escapeXml(invoice.serviceOrder?.title ?? '')}</Title>
  </ServiceOrder>
  <Amounts>
    <Gross>${this.formatDecimal(invoice.grossAmount)}</Gross>
    <Discount>${this.formatDecimal(invoice.discountAmount)}</Discount>
    <Tax>${this.formatDecimal(invoice.taxAmount)}</Tax>
    <Net>${this.formatDecimal(invoice.netAmount)}</Net>
  </Amounts>
  <IssueDate>${this.formatIso(invoice.issueDate)}</IssueDate>
  <DueDate>${invoice.dueDate ? this.formatIso(invoice.dueDate) : ''}</DueDate>
  <Description>${this.escapeXml(invoice.description ?? '')}</Description>
  <ExternalReference>${this.escapeXml(invoice.externalReference ?? '')}</ExternalReference>
  <GeneratedAt>${new Date().toISOString()}</GeneratedAt>
</Invoice>`;
  }

  private buildInvoiceEmailText(invoice: Awaited<ReturnType<InvoicesService['loadInvoiceForDocument']>>): string {
    const displayNumber = `${invoice.series}-${invoice.invoiceNumber}`;
    return [
      `Segue em anexo a nota fiscal ${displayNumber}.`,
      `Cliente: ${invoice.client?.name ?? 'Nao informado'}`,
      `Valor liquido: R$ ${this.formatCurrency(invoice.netAmount)}`,
      '',
      'Este e um envio automatico do sistema.'
    ].join('\n');
  }

  private buildInvoiceEmailHtml(invoice: Awaited<ReturnType<InvoicesService['loadInvoiceForDocument']>>, text: string): string {
    const displayNumber = `${invoice.series}-${invoice.invoiceNumber}`;
    const htmlText = this.escapeHtml(text).replace(/\n/g, '<br>');
    return `<!DOCTYPE html>
<html>
  <head><meta charset="utf-8"></head>
  <body style="font-family: Arial, sans-serif; color: #111827;">
    <div style="max-width: 720px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
      <h2 style="margin-top: 0;">Nota fiscal ${displayNumber}</h2>
      <p><strong>Cliente:</strong> ${this.escapeHtml(invoice.client?.name ?? 'Nao informado')}</p>
      <p><strong>OS:</strong> #${invoice.serviceOrder?.orderNumber ?? '-'} ${this.escapeHtml(invoice.serviceOrder?.title ?? '')}</p>
      <p><strong>Valor liquido:</strong> R$ ${this.formatCurrency(invoice.netAmount)}</p>
      <div style="margin: 20px 0; padding: 16px; background: #f9fafb; border-radius: 8px;">
        ${htmlText}
      </div>
      <p style="color: #6b7280; font-size: 12px;">Mensagem gerada automaticamente pelo sistema.</p>
    </div>
  </body>
</html>`;
  }

  private async writeUploadedFile(file: UploadableFile): Promise<string> {
    const safeBaseName = file.originalname
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
    const storagePath = `invoices/${randomUUID()}-${safeBaseName || 'attachment'}`;
    const absolutePath = this.resolveUploadPath(storagePath);

    await fs.mkdir(dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, file.buffer);

    return storagePath;
  }

  private async writeGeneratedDocument(kind: 'pdf' | 'xml', filename: string, buffer: Buffer): Promise<string> {
    const storagePath = `invoices/generated/${kind}/${randomUUID()}-${filename}`;
    const absolutePath = this.resolveUploadPath(storagePath);
    await fs.mkdir(dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, buffer);
    return storagePath;
  }

  private resolveUploadPath(storagePath: string): string {
    const normalizedStoragePath = storagePath.replace(/^\/+/, '');
    const absolutePath = resolve(UPLOADS_ROOT, normalizedStoragePath);
    const root = resolve(UPLOADS_ROOT);
    const rootWithSeparator = `${root}${sep}`;

    if (absolutePath !== root && !absolutePath.startsWith(rootWithSeparator)) {
      throw new BadRequestException('Caminho de upload invalido');
    }

    return absolutePath;
  }

  private buildAttachmentDownloadUrl(storagePath: string): string {
    return `/uploads/${storagePath.replace(/^\/+/, '')}`;
  }

  private buildMinimalPdf(content: string): Buffer {
    const header = '%PDF-1.4\n';
    const objects = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
      '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
    ];
    const stream = `5 0 obj\n<< /Length ${Buffer.byteLength(content, 'utf8')} >>\nstream\n${content}\nendstream\nendobj\n`;
    const offsets: number[] = [0];
    let body = header;
    let offset = Buffer.byteLength(header, 'utf8');

    for (const part of [...objects, stream]) {
      offsets.push(offset);
      body += part;
      offset += Buffer.byteLength(part, 'utf8');
    }

    const xrefOffset = Buffer.byteLength(body, 'utf8');
    const xrefEntries = [
      'xref\n',
      '0 6\n',
      '0000000000 65535 f \n',
      ...offsets.slice(1).map((entry) => `${String(entry).padStart(10, '0')} 00000 n \n`),
      'trailer\n<< /Size 6 /Root 1 0 R >>\n',
      'startxref\n',
      `${xrefOffset}\n`,
      '%%EOF\n'
    ].join('');

    return Buffer.from(`${body}${xrefEntries}`, 'utf8');
  }

  private formatCurrency(value: Prisma.Decimal | number): string {
    return this.toNumber(value).toFixed(2).replace('.', ',');
  }

  private formatDecimal(value: Prisma.Decimal | number): string {
    return this.toNumber(value).toFixed(2);
  }

  private formatDate(value: Date): string {
    return new Intl.DateTimeFormat('pt-BR').format(value);
  }

  private formatIso(value: Date): string {
    return value.toISOString();
  }

  private escapePdfText(value: string): string {
    let sanitized = '';

    for (const char of value) {
      sanitized += char.charCodeAt(0) < 32 ? ' ' : char;
    }

    return sanitized
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  private escapeXml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
