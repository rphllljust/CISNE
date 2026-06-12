import type { CompanySetting, IntegrationSetting, Permission, PlatformSetting, ReferenceData, ReferenceDataType, Role } from '@prisma/client';

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 8);
}

export function makeCompanySetting(overrides: Partial<CompanySetting> = {}): CompanySetting {
  return {
    id: 'company-' + randomSuffix(),
    key: 'primary',
    legalName: 'Cisne Rondonia Comercio e Servicos LTDA',
    tradeName: 'Cisne Rondonia',
    taxId: '11.897.171/0001-81',
    stateRegistration: '',
    municipalRegistration: '',
    street: '',
    number: '',
    district: '',
    city: 'Porto Velho',
    state: 'RO',
    zipCode: '',
    phone: '',
    email: '',
    website: '',
    legalResponsible: '',
    logoUrl: '',
    notes: '',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

export function makePlatformSetting(
  overrides: Partial<PlatformSetting> & { value?: unknown } = {}
): PlatformSetting {
  return {
    id: 'platform-' + randomSuffix(),
    section: 'general',
    key: 'platformName',
    value: 'Operations Management Platform',
    isSensitive: false,
    isCritical: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

export function makeReferenceDataType(overrides: Partial<ReferenceDataType> = {}): ReferenceDataType {
  return {
    id: 'type-' + randomSuffix(),
    code: 'service_type',
    name: 'Tipos de servico',
    description: null,
    module: 'Ordem de Servico',
    isSystem: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

export function makeReferenceData(
  overrides: Partial<ReferenceData> = {},
  type: ReferenceDataType = makeReferenceDataType()
): ReferenceData & { type: ReferenceDataType } {
  return {
    id: 'ref-' + randomSuffix(),
    typeId: type.id,
    code: 'locacao-e-aluguel',
    name: 'Locacao e Aluguel',
    description: null,
    module: 'Ordem de Servico',
    isActive: true,
    displayOrder: 0,
    metadata: null,
    type,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

export function makeIntegrationSetting(overrides: Partial<IntegrationSetting> = {}): IntegrationSetting {
  return {
    id: 'integration-' + randomSuffix(),
    code: 'fiscal_api',
    name: 'API fiscal',
    provider: 'Fiscal',
    environment: 'HOMOLOGACAO',
    status: 'INATIVA',
    endpointUrl: null,
    credentials: null,
    metadata: null,
    lastTestedAt: null,
    lastTestStatus: null,
    lastError: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

export function makeRole(overrides: Partial<Role> = {}): Role {
  return {
    id: 'role-' + randomSuffix(),
    name: 'SUPER_ADMIN',
    description: 'Administrador',
    isSystem: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

export function makePermission(overrides: Partial<Permission> = {}): Permission {
  return {
    id: 'perm-' + randomSuffix(),
    code: 'settings:read',
    description: 'Leitura de configuracoes',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}
