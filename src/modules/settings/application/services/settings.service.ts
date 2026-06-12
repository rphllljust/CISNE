import {
  BadRequestException,
  ConflictException,
  Injectable,
  OnModuleInit,
  NotFoundException
} from '@nestjs/common';
import { Prisma, type CompanySetting, type IntegrationSetting, type PlatformSetting, type ReferenceData, type ReferenceDataType, type Role, type Permission } from '@prisma/client';

import { isValidCpfCnpj } from '../../../../common/utils/cpf-cnpj';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../audit/application/services/audit.service';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import {
  DEFAULT_COMPANY_SETTING,
  DEFAULT_INTEGRATION_SEEDS,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_REFERENCE_DATA_SEEDS
} from '../constants/settings-defaults';
import {
  CreateReferenceDataDto,
  CreateReferenceDataTypeDto,
  ListReferenceDataQueryDto,
  UpdateCompanySettingsDto,
  UpdateIntegrationSettingDto,
  UpdateReferenceDataDto,
  UpdateReferenceDataTypeDto,
  UpdateRolePermissionsDto,
  UpdateSettingsDto
} from '../dto/settings.dto';

interface PlatformSettingView extends Omit<PlatformSetting, 'value'> {
  value: unknown;
  displayValue: unknown;
}

interface SettingsOverview {
  company: CompanySetting | null;
  platformSettings: PlatformSettingView[];
  referenceDataTypes: Array<ReferenceDataType & { itemCount: number }>;
  referenceData: Array<ReferenceData & { typeCode: string; typeName: string }>;
  accessControl: {
    roles: Array<Role & { permissions: string[] }>;
    permissions: Permission[];
  };
  integrations: Array<IntegrationSetting & { credentialsMasked: string | null }>;
}

function normalizeCode(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isCriticalKey(section: string, key: string): boolean {
  return DEFAULT_PLATFORM_SETTINGS.some((item) => item.section === section && item.key === key && item.isCritical);
}

function maskValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.length > 0 ? '[protegido]' : value;
  }

  if (typeof value === 'object') {
    return '[protegido]';
  }

  if (typeof value === 'string') {
    return value.length > 4 ? `${value.slice(0, 2)}****${value.slice(-2)}` : '****';
  }

  return '****';
}

function toPlainRecord<T extends Record<string, unknown>>(value: T): T {
  return { ...value };
}

@Injectable()
export class SettingsService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureDefaults(false);
  }

  async getOverview(): Promise<SettingsOverview> {
    await this.ensureDefaults(false);

    const [company, platformSettings, referenceDataTypes, referenceData, roles, permissions, integrations] =
      await Promise.all([
        this.prisma.companySetting.findFirst({ where: { key: 'primary' } }),
        this.prisma.platformSetting.findMany({ orderBy: [{ section: 'asc' }, { key: 'asc' }] }),
        this.prisma.referenceDataType.findMany({ orderBy: [{ name: 'asc' }] }),
        this.prisma.referenceData.findMany({
          include: { type: true },
          orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }]
        }),
        this.prisma.role.findMany({
          include: {
            rolePermissions: {
              include: {
                permission: true
              }
            }
          },
          orderBy: [{ name: 'asc' }]
        }),
        this.prisma.permission.findMany({ orderBy: [{ code: 'asc' }] }),
        this.prisma.integrationSetting.findMany({ orderBy: [{ name: 'asc' }] })
      ]);

    const referenceDataTypesWithCount = referenceDataTypes.map((type) => ({
      ...type,
      itemCount: referenceData.filter((item) => item.typeId === type.id).length
    }));

    return {
      company,
      platformSettings: platformSettings.map((setting) => ({
        ...setting,
        value: setting.isSensitive ? maskValue(setting.value) : setting.value,
        displayValue: setting.isSensitive ? maskValue(setting.value) : setting.value
      })),
      referenceDataTypes: referenceDataTypesWithCount,
      referenceData: referenceData.map((item) => ({
        ...item,
        typeCode: item.type.code,
        typeName: item.type.name
      })),
      accessControl: {
        roles: roles.map((role) => ({
          ...role,
          permissions: role.rolePermissions.map((entry) => entry.permission.code)
        })),
        permissions
      },
      integrations: integrations.map((integration) => {
        const { credentials, ...safeIntegration } = integration;
        return {
          ...safeIntegration,
          credentials: null,
          credentialsMasked: credentials ? '********' : null
        };
      })
    };
  }

  async exportSettings(): Promise<SettingsOverview> {
    return this.getOverview();
  }

  async updateSettings(input: UpdateSettingsDto, actor?: JwtUserPayload): Promise<SettingsOverview> {
    const changes: Array<{ section: string; key: string; before: unknown; after: unknown }> = [];
    const platformChanges = input.platformSettings ?? [];
    const criticalChanges = platformChanges
      .filter((setting) => setting.section && setting.key)
      .filter((setting) => (setting.isCritical ?? isCriticalKey(setting.section, setting.key)) === true)
      .map((setting) => `${setting.section}.${setting.key}`);

    if (criticalChanges.length > 0 && !input.reason) {
      throw new BadRequestException('Alteracoes criticas exigem motivo');
    }

    if (input.company) {
      const company = await this.prisma.companySetting.findFirst({ where: { key: 'primary' } });
      const companyUpdate = this.normalizeCompanyUpdate(input.company);

      if (companyUpdate.taxId && !isValidCpfCnpj(companyUpdate.taxId)) {
        throw new BadRequestException('CPF/CNPJ da empresa invalido');
      }

      const merged = {
        legalName: companyUpdate.legalName ?? company?.legalName ?? DEFAULT_COMPANY_SETTING.legalName,
        tradeName: companyUpdate.tradeName ?? company?.tradeName ?? DEFAULT_COMPANY_SETTING.tradeName,
        taxId: companyUpdate.taxId ?? company?.taxId ?? DEFAULT_COMPANY_SETTING.taxId,
        stateRegistration:
          companyUpdate.stateRegistration ?? company?.stateRegistration ?? DEFAULT_COMPANY_SETTING.stateRegistration,
        municipalRegistration:
          companyUpdate.municipalRegistration ?? company?.municipalRegistration ?? DEFAULT_COMPANY_SETTING.municipalRegistration,
        street: companyUpdate.street ?? company?.street ?? DEFAULT_COMPANY_SETTING.street,
        number: companyUpdate.number ?? company?.number ?? DEFAULT_COMPANY_SETTING.number,
        district: companyUpdate.district ?? company?.district ?? DEFAULT_COMPANY_SETTING.district,
        city: companyUpdate.city ?? company?.city ?? DEFAULT_COMPANY_SETTING.city,
        state: companyUpdate.state ?? company?.state ?? DEFAULT_COMPANY_SETTING.state,
        zipCode: companyUpdate.zipCode ?? company?.zipCode ?? DEFAULT_COMPANY_SETTING.zipCode,
        phone: companyUpdate.phone ?? company?.phone ?? DEFAULT_COMPANY_SETTING.phone,
        email: companyUpdate.email ?? company?.email ?? DEFAULT_COMPANY_SETTING.email,
        website: companyUpdate.website ?? company?.website ?? DEFAULT_COMPANY_SETTING.website,
        legalResponsible: companyUpdate.legalResponsible ?? company?.legalResponsible ?? DEFAULT_COMPANY_SETTING.legalResponsible,
        logoUrl: companyUpdate.logoUrl ?? company?.logoUrl ?? DEFAULT_COMPANY_SETTING.logoUrl,
        notes: companyUpdate.notes ?? company?.notes ?? DEFAULT_COMPANY_SETTING.notes
      };

      await this.prisma.companySetting.upsert({
        where: { key: 'primary' },
        update: merged,
        create: {
          key: 'primary',
          ...DEFAULT_COMPANY_SETTING,
          ...merged
        }
      });

      changes.push({
        section: 'company',
        key: 'primary',
        before: company,
        after: merged
      });
    }

    if (platformChanges.length > 0) {
      for (const setting of platformChanges) {
        if (!setting.section || !setting.key) {
          continue;
        }

        const current = await this.prisma.platformSetting.findUnique({
          where: {
            section_key: {
              section: setting.section,
              key: setting.key
            }
          }
        });

        const nextIsCritical = setting.isCritical ?? isCriticalKey(setting.section, setting.key);
        if (nextIsCritical) {
          criticalChanges.push(`${setting.section}.${setting.key}`);
        }

        await this.prisma.platformSetting.upsert({
          where: {
            section_key: {
              section: setting.section,
              key: setting.key
            }
          },
          update: {
            value: setting.value as Prisma.InputJsonValue,
            isSensitive: setting.isSensitive ?? current?.isSensitive ?? false,
            isCritical: nextIsCritical ?? current?.isCritical ?? false
          },
          create: {
            section: setting.section,
            key: setting.key,
            value: setting.value as Prisma.InputJsonValue,
            isSensitive: setting.isSensitive ?? false,
            isCritical: nextIsCritical ?? false
          }
        });

        changes.push({
          section: setting.section,
          key: setting.key,
          before: current?.value,
          after: setting.value
        });
      }
    }
    if (changes.length > 0) {
      await this.auditService.register({
        actorId: actor?.sub,
        action: 'SETTINGS_UPDATED',
        actionType: 'UPDATE',
        module: 'settings',
        entityName: 'SettingsOverview',
        entityId: 'overview',
        description: 'Atualização de configurações do sistema',
        resource: 'settings',
        resourceId: 'overview',
        before: { changes: changes.map((item) => ({ section: item.section, key: item.key, before: item.before })) },
        after: { changes: changes.map((item) => ({ section: item.section, key: item.key, after: item.after })) },
        metadata: {
          criticalChanges,
          reason: input.reason ?? null
        },
        severity: criticalChanges.length > 0 ? 'ERROR' : 'INFO',
        status: 'SUCCESS'
      });
    }

    return this.getOverview();
  }

  async restoreDefaults(actor?: JwtUserPayload, reason?: string): Promise<SettingsOverview> {
    const criticalKeys = DEFAULT_PLATFORM_SETTINGS.filter((item) => item.isCritical).map((item) => `${item.section}.${item.key}`);
    if (!reason) {
      throw new BadRequestException('Motivo da restauracao e obrigatorio');
    }

    for (const item of DEFAULT_PLATFORM_SETTINGS) {
      await this.prisma.platformSetting.upsert({
        where: {
          section_key: {
            section: item.section,
            key: item.key
          }
        },
        update: {
          value: item.value as Prisma.InputJsonValue,
          isSensitive: item.isSensitive ?? false,
          isCritical: item.isCritical ?? false
        },
        create: {
          section: item.section,
          key: item.key,
          value: item.value as Prisma.InputJsonValue,
          isSensitive: item.isSensitive ?? false,
          isCritical: item.isCritical ?? false
        }
      });
    }

    await this.prisma.companySetting.upsert({
      where: { key: 'primary' },
      update: DEFAULT_COMPANY_SETTING,
      create: {
        key: 'primary',
        ...DEFAULT_COMPANY_SETTING
      }
    });

    for (const integration of DEFAULT_INTEGRATION_SEEDS) {
      await this.prisma.integrationSetting.upsert({
        where: { code: integration.code },
        update: {
          name: integration.name,
          provider: integration.provider,
          environment: integration.environment,
          status: integration.status,
          isActive: false
        },
        create: {
          code: integration.code,
          name: integration.name,
          provider: integration.provider,
          environment: integration.environment,
          status: integration.status,
          isActive: false
        }
      });
    }

    await this.auditService.register({
      actorId: actor?.sub,
      action: 'SETTINGS_RESET',
      actionType: 'UPDATE',
      module: 'settings',
      entityName: 'SettingsOverview',
      entityId: 'overview',
      description: 'Restauração das configurações padrão',
      resource: 'settings',
      resourceId: 'overview',
      metadata: {
        reason,
        criticalKeys
      },
      severity: 'ERROR',
      status: 'SUCCESS'
    });

    return this.getOverview();
  }

  async listReferenceDataTypes(): Promise<ReferenceDataType[]> {
    await this.ensureDefaults(false);
    return this.prisma.referenceDataType.findMany({ orderBy: [{ name: 'asc' }] });
  }

  async createReferenceDataType(dto: CreateReferenceDataTypeDto, actor?: JwtUserPayload): Promise<ReferenceDataType> {
    const code = normalizeCode(dto.code ?? dto.name);
    const existing = await this.prisma.referenceDataType.findUnique({ where: { code } });
    if (existing) {
      throw new ConflictException('Tipo de dado de referencia ja cadastrado');
    }

    const created = await this.prisma.referenceDataType.create({
      data: {
        code,
        name: dto.name,
        description: dto.description,
        module: dto.module,
        isSystem: dto.isSystem ?? false
      }
    });

    await this.auditService.register({
      actorId: actor?.sub,
      action: 'REFERENCE_DATA_TYPE_CREATED',
      resource: 'settings',
      resourceId: created.id,
      after: created,
      metadata: { typeCode: created.code },
      severity: 'INFO'
    });

    return created;
  }

  async updateReferenceDataType(
    id: string,
    dto: UpdateReferenceDataTypeDto,
    actor?: JwtUserPayload
  ): Promise<ReferenceDataType> {
    const current = await this.prisma.referenceDataType.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException('Tipo de dado de referencia nao encontrado');
    }

    const update = {
      name: dto.name ?? current.name,
      code: dto.code ? normalizeCode(dto.code) : current.code,
      description: dto.description ?? current.description,
      module: dto.module ?? current.module,
      isSystem: dto.isSystem ?? current.isSystem
    };

    if (update.code !== current.code) {
      const codeExists = await this.prisma.referenceDataType.findUnique({ where: { code: update.code } });
      if (codeExists) {
        throw new ConflictException('Codigo de tipo de referencia ja cadastrado');
      }
    }

    const updated = await this.prisma.referenceDataType.update({
      where: { id },
      data: update
    });

    await this.auditService.register({
      actorId: actor?.sub,
      action: 'REFERENCE_DATA_TYPE_UPDATED',
      resource: 'settings',
      resourceId: id,
      before: current,
      after: updated,
      metadata: { typeCode: updated.code },
      severity: 'INFO'
    });

    return updated;
  }

  async listReferenceData(query: ListReferenceDataQueryDto): Promise<{
    items: Array<ReferenceData & { typeCode: string; typeName: string }>;
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    await this.ensureDefaults(false);

    const activeFilter =
      query.isActive === 'true'
        ? true
        : query.isActive === 'false'
          ? false
          : undefined;

    const where: Prisma.ReferenceDataWhereInput = {
      ...(query.typeCode ? { type: { code: query.typeCode } } : {}),
      ...(query.module ? { module: query.module } : {}),
      ...(activeFilter !== undefined ? { isActive: activeFilter } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { code: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } }
            ]
          }
        : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.referenceData.findMany({
        where,
        include: { type: true },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }]
      }),
      this.prisma.referenceData.count({ where })
    ]);

    return {
      items: items.map((item) => ({
        ...item,
        typeCode: item.type.code,
        typeName: item.type.name
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit)
      }
    };
  }

  async createReferenceData(dto: CreateReferenceDataDto, actor?: JwtUserPayload): Promise<ReferenceData> {
    const type = await this.prisma.referenceDataType.findUnique({ where: { code: dto.typeCode } });
    if (!type) {
      throw new NotFoundException('Tipo de dado de referencia nao encontrado');
    }

    const code = normalizeCode(dto.code ?? dto.name);
    const existing = await this.prisma.referenceData.findUnique({
      where: {
        typeId_code: {
          typeId: type.id,
          code
        }
      }
    });

    if (existing) {
      throw new ConflictException('Dado de referencia ja cadastrado');
    }

    const created = await this.prisma.referenceData.create({
      data: {
        typeId: type.id,
        code,
        name: dto.name,
        description: dto.description,
        module: dto.module ?? type.module,
        isActive: dto.isActive ?? true,
        displayOrder: dto.displayOrder ?? 0
      }
    });

    await this.auditService.register({
      actorId: actor?.sub,
      action: 'REFERENCE_DATA_CREATED',
      resource: 'settings',
      resourceId: created.id,
      after: created,
      metadata: { typeCode: type.code },
      severity: 'INFO'
    });

    return created;
  }

  async updateReferenceData(id: string, dto: UpdateReferenceDataDto, actor?: JwtUserPayload): Promise<ReferenceData> {
    const current = await this.prisma.referenceData.findUnique({ where: { id }, include: { type: true } });
    if (!current) {
      throw new NotFoundException('Dado de referencia nao encontrado');
    }

    const nextType = dto.typeCode
      ? await this.prisma.referenceDataType.findUnique({ where: { code: dto.typeCode } })
      : current.type;

    if (!nextType) {
      throw new NotFoundException('Tipo de dado de referencia nao encontrado');
    }

    const code = dto.code ? normalizeCode(dto.code) : current.code;
    if (nextType.id !== current.typeId || code !== current.code) {
      const exists = await this.prisma.referenceData.findUnique({
        where: {
          typeId_code: {
            typeId: nextType.id,
            code
          }
        }
      });

      if (exists && exists.id !== current.id) {
        throw new ConflictException('Dado de referencia ja cadastrado');
      }
    }

    const updated = await this.prisma.referenceData.update({
      where: { id },
      data: {
        typeId: nextType.id,
        code,
        name: dto.name ?? current.name,
        description: dto.description ?? current.description,
        module: dto.module ?? current.module,
        isActive: dto.isActive ?? current.isActive,
        displayOrder: dto.displayOrder ?? current.displayOrder
      }
    });

    await this.auditService.register({
      actorId: actor?.sub,
      action: 'REFERENCE_DATA_UPDATED',
      resource: 'settings',
      resourceId: id,
      before: current,
      after: updated,
      metadata: { typeCode: nextType.code },
      severity: 'INFO'
    });

    return updated;
  }

  async getAccessControl(): Promise<{
    roles: Array<Role & { permissions: string[] }>;
    permissions: Permission[];
  }> {
    const [roles, permissions] = await Promise.all([
      this.prisma.role.findMany({
        include: {
          rolePermissions: {
            include: {
              permission: true
            }
          }
        },
        orderBy: [{ name: 'asc' }]
      }),
      this.prisma.permission.findMany({ orderBy: [{ code: 'asc' }] })
    ]);

    return {
      roles: roles.map((role) => ({
        ...role,
        permissions: role.rolePermissions.map((entry) => entry.permission.code)
      })),
      permissions
    };
  }

  async updateRolePermissions(
    roleId: string,
    dto: UpdateRolePermissionsDto,
    actor?: JwtUserPayload
  ): Promise<{ roleId: string; permissions: string[] }> {
    const role = await this.prisma.role.findUnique({
      where: { id: roleId },
      include: {
        rolePermissions: {
          include: {
            permission: true
          }
        }
      }
    });

    if (!role) {
      throw new NotFoundException('Perfil nao encontrado');
    }

    const permissions = await this.prisma.permission.findMany({
      where: {
        code: { in: dto.permissionCodes }
      }
    });

    const missingCodes = dto.permissionCodes.filter(
      (code) => !permissions.some((permission) => permission.code === code)
    );

    if (missingCodes.length > 0) {
      throw new BadRequestException(`Permissoes invalidas: ${missingCodes.join(', ')}`);
    }

    await this.prisma.rolePermission.deleteMany({ where: { roleId } });
    await this.prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({
        roleId,
        permissionId: permission.id
      }))
    });

    await this.auditService.register({
      actorId: actor?.sub,
      action: 'ROLE_PERMISSIONS_UPDATED',
      actionType: 'UPDATE',
      module: 'settings',
      entityName: 'Role',
      entityId: roleId,
      description: `Atualização de permissões do perfil ${role.name}`,
      resource: 'settings',
      resourceId: roleId,
      before: {
        role: role.name,
        permissions: role.rolePermissions.map((entry) => entry.permission.code)
      },
      after: {
        role: role.name,
        permissions: dto.permissionCodes
      },
      metadata: { reason: dto.reason ?? null },
      severity: 'ERROR',
      status: 'SUCCESS'
    });

    return {
      roleId,
      permissions: dto.permissionCodes
    };
  }

  async listIntegrations(): Promise<Array<IntegrationSetting & { credentialsMasked: string | null }>> {
    await this.ensureDefaults(false);
    const integrations = await this.prisma.integrationSetting.findMany({ orderBy: [{ name: 'asc' }] });

    return integrations.map((integration) => {
      const { credentials, ...safeIntegration } = integration;
      return {
        ...safeIntegration,
        credentials: null,
        credentialsMasked: credentials ? '********' : null
      };
    });
  }

  async updateIntegration(
    id: string,
    dto: UpdateIntegrationSettingDto,
    actor?: JwtUserPayload
  ): Promise<IntegrationSetting & { credentialsMasked: string | null }> {
    const current = await this.prisma.integrationSetting.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException('Integracao nao encontrada');
    }

      const updated = await this.prisma.integrationSetting.update({
        where: { id },
        data: {
          name: dto.name ?? current.name,
          provider: dto.provider ?? current.provider,
          environment: dto.environment ?? current.environment,
          status: dto.status ?? current.status,
          endpointUrl: dto.endpointUrl ?? current.endpointUrl,
          credentials: dto.credentials
            ? (dto.credentials as Prisma.InputJsonValue)
            : current.credentials ?? Prisma.JsonNull,
          metadata: dto.metadata ? (dto.metadata as Prisma.InputJsonValue) : current.metadata ?? Prisma.JsonNull,
          isActive: dto.isActive ?? current.isActive
        }
      });

    await this.auditService.register({
      actorId: actor?.sub,
      action: 'INTEGRATION_UPDATED',
      resource: 'settings',
      resourceId: id,
      before: current,
      after: updated,
      metadata: { code: updated.code },
      severity: 'INFO'
    });

    return {
      ...(() => {
        const { credentials, ...safeIntegration } = updated;
        return safeIntegration;
      })(),
      credentials: null,
      credentialsMasked: updated.credentials ? '********' : null
    };
  }

  async testIntegration(
    id: string,
    actor?: JwtUserPayload
  ): Promise<{ id: string; status: string; message: string }> {
    const integration = await this.prisma.integrationSetting.findUnique({ where: { id } });
    if (!integration) {
      throw new NotFoundException('Integracao nao encontrada');
    }

    let status = 'ERRO';
    let message = 'Nao foi possivel testar a integracao.';

    if (!integration.endpointUrl) {
      status = 'INATIVA';
      message = 'Endpoint nao configurado.';
    } else {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const response = await fetch(integration.endpointUrl, {
          method: 'GET',
          signal: controller.signal
        });
        clearTimeout(timeout);

        if (response.ok) {
          status = 'ATIVA';
          message = 'Conexao testada com sucesso.';
        } else {
          message = `Resposta invalida: ${response.status}`;
        }
      } catch (error) {
        message = error instanceof Error ? error.message : 'Falha desconhecida na conexao.';
      }
    }

    await this.prisma.integrationSetting.update({
      where: { id },
      data: {
        lastTestedAt: new Date(),
        lastTestStatus: status,
        lastError: status === 'ATIVA' ? null : message,
        status
      }
    });

    await this.auditService.register({
      actorId: actor?.sub,
      action: 'INTEGRATION_TESTED',
      resource: 'settings',
      resourceId: id,
      metadata: {
        status,
        message
      },
      severity: status === 'ATIVA' ? 'INFO' : 'ERROR'
    });

    return { id, status, message };
  }

  private normalizeCompanyUpdate(input: UpdateCompanySettingsDto): UpdateCompanySettingsDto {
    return { ...input };
  }

  private async ensureDefaults(overwrite = false): Promise<void> {
    const company = await this.prisma.companySetting.findFirst({ where: { key: 'primary' } });
    if (!company) {
      await this.prisma.companySetting.create({
        data: {
          key: 'primary',
          ...DEFAULT_COMPANY_SETTING
        }
      });
    } else if (overwrite) {
      await this.prisma.companySetting.update({
        where: { key: 'primary' },
        data: DEFAULT_COMPANY_SETTING
      });
    }

    for (const setting of DEFAULT_PLATFORM_SETTINGS) {
      const existing = await this.prisma.platformSetting.findUnique({
        where: {
          section_key: {
            section: setting.section,
            key: setting.key
          }
        }
      });

      if (!existing) {
        await this.prisma.platformSetting.create({
          data: {
            section: setting.section,
            key: setting.key,
            value: setting.value as Prisma.InputJsonValue,
            isSensitive: setting.isSensitive ?? false,
            isCritical: setting.isCritical ?? false
          }
        });
      } else if (overwrite) {
        await this.prisma.platformSetting.update({
          where: {
            section_key: {
              section: setting.section,
              key: setting.key
            }
          },
          data: {
            value: setting.value as Prisma.InputJsonValue,
            isSensitive: setting.isSensitive ?? false,
            isCritical: setting.isCritical ?? false
          }
        });
      }
    }

    for (const typeSeed of DEFAULT_REFERENCE_DATA_SEEDS) {
      const type = await this.prisma.referenceDataType.upsert({
        where: { code: typeSeed.code },
        update: overwrite
          ? {
              name: typeSeed.name,
              description: null,
              module: typeSeed.module,
              isSystem: true
            }
          : {},
        create: {
          code: typeSeed.code,
          name: typeSeed.name,
          description: null,
          module: typeSeed.module,
          isSystem: true
        }
      });

      for (let index = 0; index < typeSeed.items.length; index += 1) {
        const itemName = typeSeed.items[index];
        const code = normalizeCode(itemName);
        const item = await this.prisma.referenceData.findUnique({
          where: {
            typeId_code: {
              typeId: type.id,
              code
            }
          }
        });

        if (!item) {
          await this.prisma.referenceData.create({
            data: {
              typeId: type.id,
              code,
              name: itemName,
              module: typeSeed.module,
              displayOrder: index
            }
          });
        } else if (overwrite) {
          await this.prisma.referenceData.update({
            where: { id: item.id },
            data: {
              name: itemName,
              module: typeSeed.module,
              displayOrder: index,
              isActive: true
            }
          });
        }
      }
    }

    for (const integrationSeed of DEFAULT_INTEGRATION_SEEDS) {
      const integration = await this.prisma.integrationSetting.findUnique({
        where: { code: integrationSeed.code }
      });

      if (!integration) {
        await this.prisma.integrationSetting.create({
          data: {
            code: integrationSeed.code,
            name: integrationSeed.name,
            provider: integrationSeed.provider,
            environment: integrationSeed.environment,
            status: integrationSeed.status,
            isActive: false
          }
        });
      } else if (overwrite) {
        await this.prisma.integrationSetting.update({
          where: { code: integrationSeed.code },
          data: {
            name: integrationSeed.name,
            provider: integrationSeed.provider,
            environment: integrationSeed.environment,
            status: integrationSeed.status
          }
        });
      }
    }
  }
}
