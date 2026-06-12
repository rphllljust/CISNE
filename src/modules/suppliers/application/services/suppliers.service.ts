import {
  ConflictException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import {
  Prisma,
  SupplierContractStatus,
  SupplierHistoryActionType,
  SupplierStatus
} from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../audit/application/services/audit.service';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import {
  CreateSupplierBankAccountDto,
  CreateSupplierContactDto,
  CreateSupplierContractDto,
  CreateSupplierDocumentDto,
  CreateSupplierDto,
  CreateSupplierHistoryDto,
  CreateSupplierOperationalLinkDto,
  ListExpiringSupplierContractsQueryDto,
  ListSuppliersQueryDto,
  UpdateSupplierBankAccountDto,
  UpdateSupplierContactDto,
  UpdateSupplierDocumentDto,
  UpdateSupplierDto,
  UpdateSupplierOperationalLinkDto
} from '../dto/suppliers.dto';

@Injectable()
export class SuppliersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
  ) {}

  private buildSupplierWhere(query: {
    active?: boolean;
    status?: SupplierStatus;
    search?: string;
    taxId?: string;
    city?: string;
    state?: string;
    responsibleInternalId?: string;
    contractActive?: boolean;
    documentPending?: boolean;
    createdFrom?: string;
    createdTo?: string;
  }): Prisma.SupplierWhereInput {
    const createdAtFilters: Prisma.DateTimeFilter = {};

    if (query.createdFrom) {
      createdAtFilters.gte = new Date(query.createdFrom);
    }

    if (query.createdTo) {
      createdAtFilters.lte = new Date(query.createdTo);
    }

    return {
      deletedAt: null,
      ...(typeof query.active === 'boolean' ? { active: query.active } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.taxId ? { taxId: { contains: query.taxId.replace(/\D/g, '') } } : {}),
      ...(query.city ? { city: { contains: query.city, mode: 'insensitive' } } : {}),
      ...(query.state ? { state: { contains: query.state, mode: 'insensitive' } } : {}),
      ...(query.responsibleInternalId ? { responsibleInternalId: query.responsibleInternalId } : {}),
      ...(query.contractActive === true
        ? {
            contracts: {
              some: {
                status: SupplierContractStatus.ACTIVE,
                OR: [{ endDate: null }, { endDate: { gt: new Date() } }]
              }
            }
          }
        : {}),
      ...(query.contractActive === false
        ? {
            OR: [
              {
                contracts: {
                  none: {
                    status: SupplierContractStatus.ACTIVE,
                    OR: [{ endDate: null }, { endDate: { gt: new Date() } }]
                  }
                }
              },
              {
                contracts: {
                  some: {
                    status: { in: [SupplierContractStatus.EXPIRED, SupplierContractStatus.CANCELED] }
                  }
                }
              }
            ]
          }
        : {}),
      ...(query.documentPending === true
        ? {
            documents: {
              some: {
                status: { in: ['PENDING', 'EXPIRED', 'REJECTED'] }
              }
            }
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { legalName: { contains: query.search, mode: 'insensitive' } },
              { taxId: { contains: query.search } },
              { contactName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
              { phone: { contains: query.search, mode: 'insensitive' } },
              { city: { contains: query.search, mode: 'insensitive' } },
              { state: { contains: query.search, mode: 'insensitive' } }
            ]
          }
        : {}),
      ...(Object.keys(createdAtFilters).length ? { createdAt: createdAtFilters } : {})
    };
  }

  async create(dto: CreateSupplierDto, actor: JwtUserPayload): Promise<Record<string, unknown>> {
    const existing = await this.prisma.supplier.findUnique({
      where: { taxId: dto.taxId },
      select: { id: true }
    });
    if (existing) {
      throw new ConflictException('Fornecedor ja cadastrado com este documento');
    }

    const status = this.resolveSupplierStatus(dto.status, dto.active);
    const active = this.resolveSupplierActive(undefined, status, dto.active);

    const created = await this.prisma.supplier.create({
      data: {
        name: dto.name,
        legalName: dto.legalName,
        taxId: dto.taxId,
        status,
        personType: dto.personType,
        category: dto.category,
        supplierType: dto.supplierType,
        municipalRegistration: dto.municipalRegistration,
        stateRegistration: dto.stateRegistration,
        email: dto.email,
        phone: dto.phone,
        contactName: dto.contactName,
        responsibleInternalId: dto.responsibleInternalId,
        zipCode: dto.zipCode,
        street: dto.street,
        number: dto.number,
        complement: dto.complement,
        district: dto.district,
        city: dto.city,
        state: dto.state,
        country: dto.country,
        reference: dto.reference,
        taxRegime: dto.taxRegime,
        mainCnae: dto.mainCnae,
        serviceDescription: dto.serviceDescription,
        withholdIss: dto.withholdIss,
        withholdInss: dto.withholdInss,
        withholdIrrf: dto.withholdIrrf,
        withholdPis: dto.withholdPis,
        withholdCofins: dto.withholdCofins,
        withholdCsll: dto.withholdCsll,
        notes: dto.notes,
        active
      }
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId: created.id,
        actionType: SupplierHistoryActionType.CREATED,
        title: 'Fornecedor cadastrado',
        after: this.buildSupplierSnapshot(created) as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SUPPLIER_CREATED',
      actionType: 'CREATE',
      module: 'suppliers',
      resource: 'supplier',
      resourceId: created.id,
      entityName: 'Supplier',
      entityId: created.id,
      description: `Fornecedor ${created.name} cadastrado`,
      status: 'SUCCESS',
      after: this.buildSupplierSnapshot(created)
    });

    return this.findById(created.id);
  }

  async findAll(query: ListSuppliersQueryDto): Promise<{
    items: Record<string, unknown>[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const where = this.buildSupplierWhere(query);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.supplier.findMany({
        where,
        include: {
          responsibleInternal: {
            select: {
              id: true,
              fullName: true,
              email: true,
              status: true
            }
          },
          contracts: {
            orderBy: { endDate: 'asc' },
            take: 5,
            select: {
              id: true,
              contractCode: true,
              title: true,
              status: true,
              startDate: true,
              endDate: true,
              monthlyValue: true
            }
          },
          contacts: {
            where: { active: true },
            orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
            take: 3,
            select: {
              id: true,
              name: true,
              role: true,
              phone: true,
              email: true,
              isPrimary: true,
              active: true
            }
          },
          bankAccounts: {
            where: { active: true },
            orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
            take: 2,
            select: {
              id: true,
              bankName: true,
              accountNumber: true,
              accountDigit: true,
              accountType: true,
              pixKey: true,
              holderName: true,
              isPrimary: true,
              active: true
            }
          },
          _count: {
            select: {
              contracts: true,
              contacts: true,
              bankAccounts: true,
              documents: true,
              operationalLinks: true,
              assets: true,
              history: true
            }
          }
        },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: this.buildOrderBy(query.sort)
      }),
      this.prisma.supplier.count({ where })
    ]);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  }

  async findById(id: string): Promise<Record<string, unknown>> {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id, deletedAt: null },
      include: {
        responsibleInternal: {
          select: {
            id: true,
            fullName: true,
            email: true,
            status: true
          }
        },
        contracts: {
          orderBy: { createdAt: 'desc' }
        },
        assets: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 30
        },
        contacts: {
          orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }]
        },
        bankAccounts: {
          orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }]
        },
        documents: {
          orderBy: { createdAt: 'desc' },
          include: { attachment: true }
        },
        operationalLinks: {
          orderBy: [{ active: 'desc' }, { createdAt: 'desc' }]
        },
        history: {
          orderBy: { createdAt: 'desc' }
        },
        _count: {
          select: {
            contracts: true,
            contacts: true,
            bankAccounts: true,
            documents: true,
            operationalLinks: true,
            assets: true,
            history: true
          }
        }
      }
    });

    if (!supplier) {
      throw new NotFoundException('Fornecedor nao encontrado');
    }

    return supplier;
  }

  async summary(query: ListSuppliersQueryDto = {} as ListSuppliersQueryDto): Promise<Record<string, unknown>> {
    const where = this.buildSupplierWhere(query);
    const baseWhere = { deletedAt: null } satisfies Prisma.SupplierWhereInput;
    const today = new Date();

    const [total, active, inactive, blocked, pendingDocuments, contractExpired, activeContractSuppliers, totalContractValue] =
      await this.prisma.$transaction([
        this.prisma.supplier.count({ where: baseWhere }),
        this.prisma.supplier.count({ where: { ...baseWhere, active: true } }),
        this.prisma.supplier.count({ where: { ...baseWhere, active: false } }),
        this.prisma.supplier.count({ where: { ...baseWhere, status: SupplierStatus.BLOCKED } }),
        this.prisma.supplier.count({
          where: {
            ...baseWhere,
            documents: { some: { status: { in: ['PENDING', 'EXPIRED', 'REJECTED'] } } }
          }
        }),
        this.prisma.supplier.count({
          where: {
            ...baseWhere,
            contracts: {
              some: {
                status: SupplierContractStatus.EXPIRED,
                OR: [{ endDate: { lte: today } }, { endDate: null }]
              }
            }
          }
        }),
        this.prisma.supplier.count({
          where: {
            ...baseWhere,
            contracts: {
              some: {
                status: SupplierContractStatus.ACTIVE,
                OR: [{ endDate: null }, { endDate: { gt: today } }]
              }
            }
          }
        }),
        this.prisma.supplierContract.aggregate({
          where: { supplier: baseWhere, status: SupplierContractStatus.ACTIVE },
          _sum: { monthlyValue: true }
        })
      ]);

    const filteredTotal = await this.prisma.supplier.count({ where });

    return {
      total,
      active,
      inactive,
      blocked,
      pendingDocuments,
      contractExpired,
      activeContractSuppliers,
      totalContractValue: totalContractValue._sum.monthlyValue ?? 0,
      filteredTotal,
      openPaymentsTotal: 0
    };
  }

  async update(
    id: string,
    dto: UpdateSupplierDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const existing = await this.prisma.supplier.findFirst({
      where: { id, deletedAt: null }
    });
    if (!existing) {
      throw new NotFoundException('Fornecedor nao encontrado');
    }

    if (dto.taxId && dto.taxId !== existing.taxId) {
      const taxInUse = await this.prisma.supplier.findUnique({
        where: { taxId: dto.taxId },
        select: { id: true }
      });
      if (taxInUse) {
        throw new ConflictException('Documento ja vinculado a outro fornecedor');
      }
    }

    const status = this.resolveSupplierStatus(dto.status, dto.active, existing.status);
    const active = this.resolveSupplierActive(existing.active, status, dto.active);
    const before = this.buildSupplierSnapshot(existing);

    const updated = await this.prisma.supplier.update({
      where: { id },
      data: {
        name: dto.name,
        legalName: dto.legalName,
        taxId: dto.taxId,
        status,
        personType: dto.personType,
        category: dto.category,
        supplierType: dto.supplierType,
        municipalRegistration: dto.municipalRegistration,
        stateRegistration: dto.stateRegistration,
        email: dto.email,
        phone: dto.phone,
        contactName: dto.contactName,
        responsibleInternalId: dto.responsibleInternalId,
        zipCode: dto.zipCode,
        street: dto.street,
        number: dto.number,
        complement: dto.complement,
        district: dto.district,
        city: dto.city,
        state: dto.state,
        country: dto.country,
        reference: dto.reference,
        taxRegime: dto.taxRegime,
        mainCnae: dto.mainCnae,
        serviceDescription: dto.serviceDescription,
        withholdIss: dto.withholdIss,
        withholdInss: dto.withholdInss,
        withholdIrrf: dto.withholdIrrf,
        withholdPis: dto.withholdPis,
        withholdCofins: dto.withholdCofins,
        withholdCsll: dto.withholdCsll,
        notes: dto.notes,
        active
      }
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId: id,
        actionType:
          existing.status !== updated.status || existing.active !== updated.active
            ? SupplierHistoryActionType.STATUS_CHANGED
            : SupplierHistoryActionType.UPDATED,
        title:
          existing.status !== updated.status || existing.active !== updated.active
            ? 'Status do fornecedor alterado'
            : 'Fornecedor atualizado',
        before: before as Prisma.InputJsonValue,
        after: this.buildSupplierSnapshot(updated) as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SUPPLIER_UPDATED',
      actionType: 'UPDATE',
      module: 'suppliers',
      resource: 'supplier',
      resourceId: id,
      entityName: 'Supplier',
      entityId: id,
      description:
        existing.status !== updated.status || existing.active !== updated.active
          ? `Status do fornecedor ${existing.name} alterado`
          : `Fornecedor ${existing.name} atualizado`,
      status: 'SUCCESS',
      before,
      after: this.buildSupplierSnapshot(updated)
    });

    return this.findById(updated.id);
  }

  async remove(id: string, actor: JwtUserPayload): Promise<void> {
    const existing = await this.prisma.supplier.findFirst({
      where: { id, deletedAt: null },
      include: {
        contracts: { select: { id: true } },
        assets: { select: { id: true } },
        contacts: { select: { id: true } },
        bankAccounts: { select: { id: true } },
        documents: { select: { id: true } },
        operationalLinks: { select: { id: true } },
        history: { select: { id: true } }
      }
    });
    if (!existing) {
      throw new NotFoundException('Fornecedor nao encontrado');
    }

    const hasDependencies =
      existing.contracts.length > 0 ||
      existing.assets.length > 0 ||
      existing.contacts.length > 0 ||
      existing.bankAccounts.length > 0 ||
      existing.documents.length > 0 ||
      existing.operationalLinks.length > 0 ||
      existing.history.length > 0;

    if (hasDependencies && !this.isSuperAdmin(actor)) {
      throw new ConflictException(
        'Fornecedor possui vinculacoes e historico e nao pode ser excluido sem permissao administrativa'
      );
    }

    await this.prisma.supplier.update({
      where: { id },
      data: {
        active: false,
        status: SupplierStatus.INACTIVE,
        deletedAt: new Date()
      }
    });

    const deletedAt = new Date();

    await this.prisma.supplierHistory.create({
      data: {
        supplierId: id,
        actionType: SupplierHistoryActionType.DELETED,
        title: 'Fornecedor removido',
        before: this.buildSupplierSnapshot(existing) as Prisma.InputJsonValue,
        after: {
          ...this.buildSupplierSnapshot(existing),
          active: false,
          status: SupplierStatus.INACTIVE,
          deletedAt: deletedAt.toISOString()
        } as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SUPPLIER_SOFT_DELETED',
      actionType: 'DELETE',
      module: 'suppliers',
      resource: 'supplier',
      resourceId: id,
      entityName: 'Supplier',
      entityId: id,
      description: `Fornecedor ${existing.name} removido logicamente`,
      status: 'SUCCESS',
      before: this.buildSupplierSnapshot(existing),
      after: {
        id: existing.id,
        name: existing.name,
        taxId: existing.taxId,
        status: SupplierStatus.INACTIVE,
        active: false
      }
    });
  }

  async addContract(
    supplierId: string,
    dto: CreateSupplierContractDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id: supplierId, deletedAt: null },
      select: { id: true, name: true, taxId: true }
    });
    if (!supplier) {
      throw new NotFoundException('Fornecedor nao encontrado');
    }

    const created = await this.prisma.supplierContract.create({
      data: {
        supplierId,
        contractCode: dto.contractCode,
        title: dto.title,
        status: dto.status,
        startDate: new Date(dto.startDate),
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        monthlyValue: dto.monthlyValue,
        renewalAlertDays: dto.renewalAlertDays,
        notes: dto.notes
      }
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType: SupplierHistoryActionType.CONTRACT_ADDED,
        title: 'Contrato adicionado ao fornecedor',
        after: {
          contractId: created.id,
          contractCode: created.contractCode,
          title: created.title,
          status: created.status
        } as Prisma.InputJsonValue,
        actorId: actor.sub,
        metadata: {
          supplierId,
          supplierName: supplier.name,
          supplierTaxId: supplier.taxId
        } as Prisma.InputJsonValue
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'SUPPLIER_CONTRACT_CREATED',
      actionType: 'CREATE',
      module: 'suppliers',
      resource: 'supplier_contract',
      resourceId: created.id,
      entityName: 'SupplierContract',
      entityId: created.id,
      description: `Contrato ${created.contractCode} adicionado ao fornecedor ${supplier.name}`,
      status: 'SUCCESS',
      before: {
        supplierId,
        supplierName: supplier.name,
        supplierTaxId: supplier.taxId
      },
      after: {
        contractId: created.id,
        contractCode: created.contractCode,
        title: created.title,
        status: created.status,
        monthlyValue: created.monthlyValue,
        supplierId
      },
      metadata: { supplierId }
    });

    return created;
  }

  async listExpiringContracts(
    query: ListExpiringSupplierContractsQueryDto
  ): Promise<Record<string, unknown>[]> {
    const today = new Date();
    const endDate = new Date(today.getTime() + query.daysAhead * 24 * 60 * 60 * 1000);

    return this.prisma.supplierContract.findMany({
      where: {
        endDate: {
          gte: today,
          lte: endDate
        },
        status: {
          in: [
            SupplierContractStatus.DRAFT,
            SupplierContractStatus.ACTIVE,
            SupplierContractStatus.SUSPENDED
          ]
        },
        supplier: {
          deletedAt: null
        }
      },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
            taxId: true,
            contactName: true,
            email: true,
            phone: true,
            status: true,
            active: true
          }
        }
      },
      orderBy: { endDate: 'asc' }
    });
  }

  async addContact(
    supplierId: string,
    dto: CreateSupplierContactDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    await this.ensureSupplierExists(supplierId);

    const created = await this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary) {
        await tx.supplierContact.updateMany({
          where: { supplierId, isPrimary: true },
          data: { isPrimary: false }
        });
      }

      return tx.supplierContact.create({
        data: {
          supplierId,
          name: dto.name,
          role: dto.role,
          department: dto.department,
          phone: dto.phone,
          whatsapp: dto.whatsapp,
          email: dto.email,
          isPrimary: dto.isPrimary,
          active: dto.active,
          notes: dto.notes
        }
      });
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType: SupplierHistoryActionType.CONTACT_ADDED,
        title: 'Contato adicionado',
        after: this.buildSupplierSnapshotForContact(created) as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });

    return created;
  }

  async updateContact(
    supplierId: string,
    contactId: string,
    dto: UpdateSupplierContactDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const existing = await this.prisma.supplierContact.findFirst({
      where: { id: contactId, supplierId }
    });
    if (!existing) {
      throw new NotFoundException('Contato nao encontrado');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary) {
        await tx.supplierContact.updateMany({
          where: { supplierId, id: { not: contactId }, isPrimary: true },
          data: { isPrimary: false }
        });
      }

      return tx.supplierContact.update({
        where: { id: contactId },
        data: {
          name: dto.name,
          role: dto.role,
          department: dto.department,
          phone: dto.phone,
          whatsapp: dto.whatsapp,
          email: dto.email,
          isPrimary: dto.isPrimary,
          active: dto.active,
          notes: dto.notes
        }
      });
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType: SupplierHistoryActionType.CONTACT_UPDATED,
        title: 'Contato atualizado',
        before: existing as Prisma.InputJsonValue,
        after: updated as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });

    return updated;
  }

  async removeContact(
    supplierId: string,
    contactId: string,
    actor: JwtUserPayload
  ): Promise<void> {
    const existing = await this.prisma.supplierContact.findFirst({
      where: { id: contactId, supplierId }
    });
    if (!existing) {
      throw new NotFoundException('Contato nao encontrado');
    }

    const updated = await this.prisma.supplierContact.update({
      where: { id: contactId },
      data: {
        active: false,
        isPrimary: false
      }
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType: SupplierHistoryActionType.CONTACT_UPDATED,
        title: 'Contato desativado',
        before: existing as Prisma.InputJsonValue,
        after: updated as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });
  }

  async addBankAccount(
    supplierId: string,
    dto: CreateSupplierBankAccountDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    await this.ensureSupplierExists(supplierId);

    const created = await this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary) {
        await tx.supplierBankAccount.updateMany({
          where: { supplierId, isPrimary: true },
          data: { isPrimary: false }
        });
      }

      return tx.supplierBankAccount.create({
        data: {
          supplierId,
          bankCode: dto.bankCode,
          bankName: dto.bankName,
          branch: dto.branch,
          accountNumber: dto.accountNumber,
          accountDigit: dto.accountDigit,
          accountType: dto.accountType,
          pixKey: dto.pixKey,
          holderName: dto.holderName,
          holderTaxId: dto.holderTaxId,
          isPrimary: dto.isPrimary,
          active: dto.active,
          notes: dto.notes
        }
      });
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType: SupplierHistoryActionType.BANK_DATA_UPDATED,
        title: 'Dados bancarios adicionados',
        after: created as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });

    return created;
  }

  async updateBankAccount(
    supplierId: string,
    bankAccountId: string,
    dto: UpdateSupplierBankAccountDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const existing = await this.prisma.supplierBankAccount.findFirst({
      where: { id: bankAccountId, supplierId }
    });
    if (!existing) {
      throw new NotFoundException('Conta bancaria nao encontrada');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary) {
        await tx.supplierBankAccount.updateMany({
          where: { supplierId, id: { not: bankAccountId }, isPrimary: true },
          data: { isPrimary: false }
        });
      }

      return tx.supplierBankAccount.update({
        where: { id: bankAccountId },
        data: {
          bankCode: dto.bankCode,
          bankName: dto.bankName,
          branch: dto.branch,
          accountNumber: dto.accountNumber,
          accountDigit: dto.accountDigit,
          accountType: dto.accountType,
          pixKey: dto.pixKey,
          holderName: dto.holderName,
          holderTaxId: dto.holderTaxId,
          isPrimary: dto.isPrimary,
          active: dto.active,
          notes: dto.notes
        }
      });
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType: SupplierHistoryActionType.BANK_DATA_UPDATED,
        title: 'Dados bancarios atualizados',
        before: existing as Prisma.InputJsonValue,
        after: updated as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });

    return updated;
  }

  async removeBankAccount(
    supplierId: string,
    bankAccountId: string,
    actor: JwtUserPayload
  ): Promise<void> {
    const existing = await this.prisma.supplierBankAccount.findFirst({
      where: { id: bankAccountId, supplierId }
    });
    if (!existing) {
      throw new NotFoundException('Conta bancaria nao encontrada');
    }

    const updated = await this.prisma.supplierBankAccount.update({
      where: { id: bankAccountId },
      data: {
        active: false,
        isPrimary: false
      }
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType: SupplierHistoryActionType.BANK_DATA_UPDATED,
        title: 'Dados bancarios desativados',
        before: existing as Prisma.InputJsonValue,
        after: updated as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });
  }

  async addDocument(
    supplierId: string,
    dto: CreateSupplierDocumentDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    await this.ensureSupplierExists(supplierId);

    const created = await this.prisma.supplierDocument.create({
      data: {
        supplierId,
        attachmentId: dto.attachmentId,
        documentType: dto.documentType,
        status: dto.status,
        documentNumber: dto.documentNumber,
        issuedAt: dto.issuedAt ? new Date(dto.issuedAt) : undefined,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
        verifiedAt: dto.verifiedAt ? new Date(dto.verifiedAt) : undefined,
        uploadedById: dto.uploadedById,
        verifiedById: dto.verifiedById,
        notes: dto.notes
      }
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType: SupplierHistoryActionType.DOCUMENT_ADDED,
        title: 'Documento adicionado',
        after: created as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });

    return created;
  }

  async updateDocument(
    supplierId: string,
    documentId: string,
    dto: UpdateSupplierDocumentDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const existing = await this.prisma.supplierDocument.findFirst({
      where: { id: documentId, supplierId }
    });
    if (!existing) {
      throw new NotFoundException('Documento nao encontrado');
    }

    const updated = await this.prisma.supplierDocument.update({
      where: { id: documentId },
      data: {
        documentType: dto.documentType,
        attachmentId: dto.attachmentId,
        status: dto.status,
        documentNumber: dto.documentNumber,
        issuedAt: dto.issuedAt ? new Date(dto.issuedAt) : undefined,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
        verifiedAt: dto.verifiedAt ? new Date(dto.verifiedAt) : undefined,
        uploadedById: dto.uploadedById,
        verifiedById: dto.verifiedById,
        notes: dto.notes
      }
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType: SupplierHistoryActionType.DOCUMENT_UPDATED,
        title: 'Documento atualizado',
        before: existing as Prisma.InputJsonValue,
        after: updated as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });

    return updated;
  }

  async addOperationalLink(
    supplierId: string,
    dto: CreateSupplierOperationalLinkDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    await this.ensureSupplierExists(supplierId);

    const created = await this.prisma.supplierOperationalLink.create({
      data: {
        supplierId,
        linkType: dto.linkType,
        referenceId: dto.referenceId,
        referenceCode: dto.referenceCode,
        referenceName: dto.referenceName,
        notes: dto.notes,
        active: dto.active
      }
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType: SupplierHistoryActionType.LINK_CREATED,
        title: 'Vinculo operacional criado',
        after: created as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });

    return created;
  }

  async updateOperationalLink(
    supplierId: string,
    operationalLinkId: string,
    dto: UpdateSupplierOperationalLinkDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    const existing = await this.prisma.supplierOperationalLink.findFirst({
      where: { id: operationalLinkId, supplierId }
    });
    if (!existing) {
      throw new NotFoundException('Vinculo operacional nao encontrado');
    }

    const updated = await this.prisma.supplierOperationalLink.update({
      where: { id: operationalLinkId },
      data: {
        linkType: dto.linkType,
        referenceId: dto.referenceId,
        referenceCode: dto.referenceCode,
        referenceName: dto.referenceName,
        notes: dto.notes,
        active: dto.active
      }
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType:
          dto.active === false
            ? SupplierHistoryActionType.LINK_REMOVED
            : SupplierHistoryActionType.UPDATED,
        title: dto.active === false ? 'Vinculo operacional desativado' : 'Vinculo operacional atualizado',
        before: existing as Prisma.InputJsonValue,
        after: updated as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });

    return updated;
  }

  async removeOperationalLink(
    supplierId: string,
    operationalLinkId: string,
    actor: JwtUserPayload
  ): Promise<void> {
    const existing = await this.prisma.supplierOperationalLink.findFirst({
      where: { id: operationalLinkId, supplierId }
    });
    if (!existing) {
      throw new NotFoundException('Vinculo operacional nao encontrado');
    }

    const updated = await this.prisma.supplierOperationalLink.update({
      where: { id: operationalLinkId },
      data: {
        active: false
      }
    });

    await this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType: SupplierHistoryActionType.LINK_REMOVED,
        title: 'Vinculo operacional removido',
        before: existing as Prisma.InputJsonValue,
        after: updated as Prisma.InputJsonValue,
        actorId: actor.sub
      }
    });
  }

  async createHistory(
    supplierId: string,
    dto: CreateSupplierHistoryDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    await this.ensureSupplierExists(supplierId);

    return this.prisma.supplierHistory.create({
      data: {
        supplierId,
        actionType: dto.actionType,
        title: dto.title,
        description: dto.description,
        before: dto.before as Prisma.InputJsonValue | undefined,
        after: dto.after as Prisma.InputJsonValue | undefined,
        metadata: dto.metadata as Prisma.InputJsonValue | undefined,
        actorId: actor.sub
      }
    });
  }

  async listSupplierContacts(supplierId: string): Promise<Record<string, unknown>[]> {
    await this.ensureSupplierExists(supplierId);

    return this.prisma.supplierContact.findMany({
      where: { supplierId },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }]
    });
  }

  async listSupplierBankAccounts(supplierId: string): Promise<Record<string, unknown>[]> {
    await this.ensureSupplierExists(supplierId);

    return this.prisma.supplierBankAccount.findMany({
      where: { supplierId },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }]
    });
  }

  async listSupplierDocuments(supplierId: string): Promise<Record<string, unknown>[]> {
    await this.ensureSupplierExists(supplierId);

    return this.prisma.supplierDocument.findMany({
      where: { supplierId },
      include: { attachment: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  async listSupplierOperationalLinks(supplierId: string): Promise<Record<string, unknown>[]> {
    await this.ensureSupplierExists(supplierId);

    return this.prisma.supplierOperationalLink.findMany({
      where: { supplierId },
      orderBy: [{ active: 'desc' }, { createdAt: 'desc' }]
    });
  }

  async listSupplierHistory(supplierId: string): Promise<Record<string, unknown>[]> {
    await this.ensureSupplierExists(supplierId);

    return this.prisma.supplierHistory.findMany({
      where: { supplierId },
      orderBy: { createdAt: 'desc' }
    });
  }

  private async ensureSupplierExists(id: string): Promise<void> {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id, deletedAt: null },
      select: { id: true }
    });
    if (!supplier) {
      throw new NotFoundException('Fornecedor nao encontrado');
    }
  }

  private isSuperAdmin(actor: JwtUserPayload): boolean {
    return actor.roles.includes('SUPER_ADMIN');
  }

  private resolveSupplierStatus(
    status?: SupplierStatus,
    active?: boolean,
    currentStatus?: SupplierStatus
  ): SupplierStatus {
    if (status) {
      return status;
    }

    if (active === false) {
      return SupplierStatus.INACTIVE;
    }

    return currentStatus ?? SupplierStatus.ACTIVE;
  }

  private resolveSupplierActive(
    currentActive: boolean | undefined,
    resolvedStatus: SupplierStatus,
    active?: boolean
  ): boolean {
    if (typeof active === 'boolean') {
      return active;
    }

    if (resolvedStatus === SupplierStatus.INACTIVE) {
      return false;
    }

    if (resolvedStatus === SupplierStatus.ACTIVE) {
      return true;
    }

    return currentActive ?? true;
  }

  private buildSupplierSnapshot(supplier: {
    id: string;
    name: string;
    legalName: string | null;
    taxId: string;
    status: SupplierStatus;
    personType?: string | null;
    category?: string | null;
    supplierType?: string | null;
    municipalRegistration?: string | null;
    stateRegistration?: string | null;
    email: string | null;
    phone: string | null;
    contactName: string | null;
    responsibleInternalId?: string | null;
    zipCode?: string | null;
    street?: string | null;
    number?: string | null;
    complement?: string | null;
    district?: string | null;
    city?: string | null;
    state?: string | null;
    country?: string | null;
    reference?: string | null;
    taxRegime?: string | null;
    mainCnae?: string | null;
    serviceDescription?: string | null;
    withholdIss?: boolean | null;
    withholdInss?: boolean | null;
    withholdIrrf?: boolean | null;
    withholdPis?: boolean | null;
    withholdCofins?: boolean | null;
    withholdCsll?: boolean | null;
    notes: string | null;
    active: boolean;
    deletedAt?: Date | null;
  }): Record<string, unknown> {
    return {
      id: supplier.id,
      name: supplier.name,
      legalName: supplier.legalName,
      taxId: supplier.taxId,
      status: supplier.status,
      personType: supplier.personType ?? null,
      category: supplier.category ?? null,
      supplierType: supplier.supplierType ?? null,
      municipalRegistration: supplier.municipalRegistration ?? null,
      stateRegistration: supplier.stateRegistration ?? null,
      email: supplier.email,
      phone: supplier.phone,
      contactName: supplier.contactName,
      responsibleInternalId: supplier.responsibleInternalId ?? null,
      zipCode: supplier.zipCode ?? null,
      street: supplier.street ?? null,
      number: supplier.number ?? null,
      complement: supplier.complement ?? null,
      district: supplier.district ?? null,
      city: supplier.city ?? null,
      state: supplier.state ?? null,
      country: supplier.country ?? null,
      reference: supplier.reference ?? null,
      taxRegime: supplier.taxRegime ?? null,
      mainCnae: supplier.mainCnae ?? null,
      serviceDescription: supplier.serviceDescription ?? null,
      withholdIss: supplier.withholdIss ?? null,
      withholdInss: supplier.withholdInss ?? null,
      withholdIrrf: supplier.withholdIrrf ?? null,
      withholdPis: supplier.withholdPis ?? null,
      withholdCofins: supplier.withholdCofins ?? null,
      withholdCsll: supplier.withholdCsll ?? null,
      notes: supplier.notes,
      active: supplier.active,
      deletedAt: supplier.deletedAt ?? null
    };
  }

  private buildSupplierSnapshotForContact(contact: {
    id: string;
    supplierId: string;
    name: string;
    role: string | null;
    department: string | null;
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
    isPrimary: boolean;
    active: boolean;
    notes: string | null;
  }): Record<string, unknown> {
    return {
      id: contact.id,
      supplierId: contact.supplierId,
      name: contact.name,
      role: contact.role,
      department: contact.department,
      phone: contact.phone,
      whatsapp: contact.whatsapp,
      email: contact.email,
      isPrimary: contact.isPrimary,
      active: contact.active,
      notes: contact.notes
    };
  }

  private buildOrderBy(sort?: string): Prisma.SupplierOrderByWithRelationInput {
    if (!sort) {
      return { createdAt: 'desc' };
    }

    const [field, direction] = sort.split(':');
    const allowedFields = new Set(['createdAt', 'updatedAt', 'name', 'taxId', 'status', 'active']);
    const safeField = allowedFields.has(field) ? field : 'createdAt';
    const safeDirection: Prisma.SortOrder = direction === 'asc' ? 'asc' : 'desc';

    return { [safeField]: safeDirection } as Prisma.SupplierOrderByWithRelationInput;
  }
}
