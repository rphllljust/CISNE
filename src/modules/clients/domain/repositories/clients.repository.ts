import type { ClientType } from '@prisma/client';

export interface FindClientsParams {
  page: number;
  limit: number;
  search?: string;
  sort?: string;
  type?: ClientType;
  active?: boolean;
  taxId?: string;
  contactName?: string;
  email?: string;
  city?: string;
  state?: string;
  contractActive?: boolean;
}

export interface ClientAddressInput {
  label?: string;
  street: string;
  number: string;
  complement?: string;
  district: string;
  city: string;
  state: string;
  zipCode: string;
  country?: string;
  isPrimary?: boolean;
}

export interface ClientContractInput {
  code: string;
  title: string;
  startDate: Date;
  endDate?: Date;
  slaId?: string;
  serviceScope?: string;
}

export interface CreateClientRepositoryInput {
  type: ClientType;
  name: string;
  legalName?: string;
  taxId: string;
  email?: string;
  phone?: string;
  mobile?: string;
  contactName?: string;
  notes?: string;
  active?: boolean;
  addresses?: ClientAddressInput[];
  contract?: ClientContractInput;
}

export interface UpdateClientRepositoryInput {
  type?: ClientType;
  name?: string;
  legalName?: string;
  taxId?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  contactName?: string;
  notes?: string;
  active?: boolean;
  addresses?: ClientAddressInput[];
}

export interface ClientWithRelations {
  id: string;
  type: ClientType;
  name: string;
  legalName: string | null;
  taxId: string;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  contactName: string | null;
  notes: string | null;
  active: boolean;
  addresses: ClientAddressInput[];
  contracts: Array<{
    id: string;
    code: string;
    title: string;
    status: string;
    startDate: Date;
    endDate: Date | null;
  }>;
  serviceOrders: Array<{
    id: string;
    orderNumber: number;
    title: string;
    status: string;
    priority: string;
    openedAt: Date;
    scheduledStartAt: Date | null;
    scheduledEndAt: Date | null;
    updatedAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClientsRepository {
  findById(id: string): Promise<ClientWithRelations | null>;
  findByTaxId(taxId: string): Promise<ClientWithRelations | null>;
  findMany(params: FindClientsParams): Promise<{ items: ClientWithRelations[]; total: number }>;
  findSummary(params: Omit<FindClientsParams, 'page' | 'limit' | 'sort'>): Promise<{
    total: number;
    active: number;
    inactive: number;
    pending: number;
  }>;
  create(input: CreateClientRepositoryInput): Promise<ClientWithRelations>;
  update(id: string, input: UpdateClientRepositoryInput): Promise<ClientWithRelations>;
  softDelete(id: string): Promise<void>;
}
