import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import type { PaginatedResult } from '@/shared/types/pagination';

export type SupplierStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'BLOCKED'
  | 'UNDER_REVIEW'
  | 'PENDING_DOCUMENTS'
  | 'CONTRACT_EXPIRED'
  | 'HOMOLOGATED'
  | 'NOT_HOMOLOGATED';

export type SupplierContractStatus = 'DRAFT' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'CANCELED';
export type SupplierBankAccountType = 'CHECKING' | 'SAVINGS' | 'PAYMENT' | 'DIGITAL' | 'OTHER';
export type SupplierDocumentType =
  | 'SOCIAL_CONTRACT'
  | 'CNPJ_CARD'
  | 'NEGATIVE_CERTIFICATE'
  | 'BANK_PROOF'
  | 'ID_DOCUMENT'
  | 'ADDRESS_PROOF'
  | 'COMMERCIAL_PROPOSAL'
  | 'CONTRACT'
  | 'INVOICE'
  | 'LICENSE'
  | 'OTHER';
export type SupplierDocumentStatus = 'PENDING' | 'VALID' | 'EXPIRED' | 'REJECTED';
export type SupplierOperationalLinkType =
  | 'SERVICE_ORDER'
  | 'ASSET'
  | 'MAINTENANCE'
  | 'INVOICE'
  | 'PAYABLE_ACCOUNT'
  | 'CONTRACT'
  | 'PURCHASE'
  | 'COST_CENTER'
  | 'PROJECT'
  | 'INTERNAL_RESPONSIBLE';

export interface SupplierContract {
  id: string;
  supplierId: string;
  contractCode: string;
  title: string;
  status: SupplierContractStatus;
  startDate: string;
  endDate?: string | null;
  monthlyValue?: number | string | null;
  renewalAlertDays: number;
  notes?: string | null;
  createdAt: string;
  supplier?: {
    id: string;
    name: string;
    taxId?: string | null;
    contactName?: string | null;
    email?: string | null;
    phone?: string | null;
    status?: SupplierStatus;
    active?: boolean;
  };
}

export interface SupplierContact {
  id: string;
  supplierId: string;
  name: string;
  role?: string | null;
  department?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  isPrimary: boolean;
  active: boolean;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierBankAccount {
  id: string;
  supplierId: string;
  bankCode?: string | null;
  bankName: string;
  branch?: string | null;
  accountNumber: string;
  accountDigit?: string | null;
  accountType: SupplierBankAccountType;
  pixKey?: string | null;
  holderName: string;
  holderTaxId?: string | null;
  notes?: string | null;
  isPrimary: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierDocument {
  id: string;
  supplierId: string;
  attachmentId?: string | null;
  documentType: SupplierDocumentType;
  status: SupplierDocumentStatus;
  documentNumber?: string | null;
  issuedAt?: string | null;
  expiresAt?: string | null;
  verifiedAt?: string | null;
  uploadedById?: string | null;
  verifiedById?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  attachment?: {
    id: string;
    filename?: string | null;
    originalName?: string | null;
    mimeType?: string | null;
    url?: string | null;
  } | null;
}

export interface SupplierHistoryEntry {
  id: string;
  supplierId: string;
  actionType: string;
  title: string;
  description?: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
  actorId?: string | null;
  createdAt: string;
}

export interface SupplierOperationalLink {
  id: string;
  supplierId: string;
  linkType: SupplierOperationalLinkType;
  referenceId?: string | null;
  referenceCode?: string | null;
  referenceName?: string | null;
  notes?: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  legalName?: string | null;
  taxId: string;
  status: SupplierStatus;
  personType?: string | null;
  category?: string | null;
  supplierType?: string | null;
  municipalRegistration?: string | null;
  stateRegistration?: string | null;
  email?: string | null;
  phone?: string | null;
  contactName?: string | null;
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
  notes?: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  responsibleInternal?: {
    id: string;
    fullName: string;
    email: string;
    status: 'ACTIVE' | 'INACTIVE';
  } | null;
  contracts?: SupplierContract[];
  contacts?: SupplierContact[];
  bankAccounts?: SupplierBankAccount[];
  documents?: SupplierDocument[];
  history?: SupplierHistoryEntry[];
  operationalLinks?: SupplierOperationalLink[];
  assets?: Array<{
    id: string;
    code: string;
    name: string;
    status: string;
    active: boolean;
    createdAt: string;
  }>;
  _count?: {
    contracts: number;
    contacts: number;
    bankAccounts: number;
    documents: number;
    operationalLinks: number;
    assets: number;
    history: number;
  };
}

export interface SupplierSummary {
  total: number;
  active: number;
  inactive: number;
  blocked: number;
  pendingDocuments: number;
  contractExpired: number;
  activeContractSuppliers: number;
  totalContractValue: number | string;
  filteredTotal: number;
  openPaymentsTotal: number;
}

export interface SuppliersFilter {
  page?: number;
  limit?: number;
  search?: string;
  taxId?: string;
  city?: string;
  state?: string;
  responsibleInternalId?: string;
  active?: boolean;
  status?: SupplierStatus;
  contractActive?: boolean;
  documentPending?: boolean;
  createdFrom?: string;
  createdTo?: string;
}

export interface CreateSupplierInput {
  name: string;
  legalName?: string;
  taxId: string;
  personType?: string;
  category?: string;
  supplierType?: string;
  municipalRegistration?: string;
  stateRegistration?: string;
  status?: SupplierStatus;
  email?: string;
  phone?: string;
  contactName?: string;
  responsibleInternalId?: string;
  zipCode?: string;
  street?: string;
  number?: string;
  complement?: string;
  district?: string;
  city?: string;
  state?: string;
  country?: string;
  reference?: string;
  taxRegime?: string;
  mainCnae?: string;
  serviceDescription?: string;
  withholdIss?: boolean;
  withholdInss?: boolean;
  withholdIrrf?: boolean;
  withholdPis?: boolean;
  withholdCofins?: boolean;
  withholdCsll?: boolean;
  notes?: string;
  active?: boolean;
}

export interface UpdateSupplierInput {
  name?: string;
  legalName?: string;
  taxId?: string;
  personType?: string;
  category?: string;
  supplierType?: string;
  municipalRegistration?: string;
  stateRegistration?: string;
  status?: SupplierStatus;
  email?: string;
  phone?: string;
  contactName?: string;
  responsibleInternalId?: string;
  zipCode?: string;
  street?: string;
  number?: string;
  complement?: string;
  district?: string;
  city?: string;
  state?: string;
  country?: string;
  reference?: string;
  taxRegime?: string;
  mainCnae?: string;
  serviceDescription?: string;
  withholdIss?: boolean;
  withholdInss?: boolean;
  withholdIrrf?: boolean;
  withholdPis?: boolean;
  withholdCofins?: boolean;
  withholdCsll?: boolean;
  notes?: string;
  active?: boolean;
}

export interface CreateSupplierContractInput {
  contractCode: string;
  title: string;
  status?: SupplierContractStatus;
  startDate: string;
  endDate?: string;
  monthlyValue?: number;
  renewalAlertDays?: number;
  notes?: string;
}

export interface CreateSupplierContactInput {
  name: string;
  role?: string;
  department?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  isPrimary?: boolean;
  active?: boolean;
  notes?: string;
}

export interface UpdateSupplierContactInput extends Partial<CreateSupplierContactInput> {}

export interface CreateSupplierBankAccountInput {
  bankCode?: string;
  bankName: string;
  branch?: string;
  accountNumber: string;
  accountDigit?: string;
  accountType?: SupplierBankAccountType;
  pixKey?: string;
  holderName: string;
  holderTaxId?: string;
  isPrimary?: boolean;
  active?: boolean;
  notes?: string;
}

export interface UpdateSupplierBankAccountInput extends Partial<CreateSupplierBankAccountInput> {}

export interface CreateSupplierDocumentInput {
  documentType: SupplierDocumentType;
  attachmentId?: string;
  status?: SupplierDocumentStatus;
  documentNumber?: string;
  issuedAt?: string;
  expiresAt?: string;
  verifiedAt?: string;
  uploadedById?: string;
  verifiedById?: string;
  notes?: string;
}

export interface UpdateSupplierDocumentInput extends Partial<CreateSupplierDocumentInput> {}

export interface CreateSupplierOperationalLinkInput {
  linkType: SupplierOperationalLinkType;
  referenceId?: string;
  referenceCode?: string;
  referenceName?: string;
  notes?: string;
  active?: boolean;
}

export interface UpdateSupplierOperationalLinkInput extends Partial<CreateSupplierOperationalLinkInput> {}

export interface CreateSupplierHistoryInput {
  actionType: string;
  title: string;
  description?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  actorId?: string;
}

export interface ExpiringContractsFilter {
  daysAhead?: number;
}

const KEYS = {
  list: (params: object) => ['suppliers', params] as const,
  detail: (id: string) => ['suppliers', id] as const,
  summary: (params: object) => ['suppliers', 'summary', params] as const,
  contracts: {
    expiring: (params: object) => ['suppliers', 'contracts', 'expiring', params] as const
  },
  contacts: (supplierId: string) => ['suppliers', supplierId, 'contacts'] as const,
  bankAccounts: (supplierId: string) => ['suppliers', supplierId, 'bank-accounts'] as const,
  documents: (supplierId: string) => ['suppliers', supplierId, 'documents'] as const,
  links: (supplierId: string) => ['suppliers', supplierId, 'links'] as const,
  history: (supplierId: string) => ['suppliers', supplierId, 'history'] as const
};

function invalidateSupplierDetail(qc: ReturnType<typeof useQueryClient>, supplierId: string): Promise<void> {
  return Promise.all([
    qc.invalidateQueries({ queryKey: ['suppliers'] }),
    qc.invalidateQueries({ queryKey: KEYS.detail(supplierId) }),
    qc.invalidateQueries({ queryKey: KEYS.contacts(supplierId) }),
    qc.invalidateQueries({ queryKey: KEYS.bankAccounts(supplierId) }),
    qc.invalidateQueries({ queryKey: KEYS.documents(supplierId) }),
    qc.invalidateQueries({ queryKey: KEYS.links(supplierId) }),
    qc.invalidateQueries({ queryKey: KEYS.history(supplierId) }),
    qc.invalidateQueries({ queryKey: ['suppliers', 'contracts', 'expiring'] })
  ]).then(() => undefined);
}

export function useSuppliers(filter: SuppliersFilter) {
  return useQuery({
    queryKey: KEYS.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<PaginatedResult<Supplier>>('/suppliers', { params: filter });
      return data;
    }
  });
}

export function useSupplierSummary(filter: Omit<SuppliersFilter, 'page' | 'limit'> = {}) {
  return useQuery({
    queryKey: KEYS.summary(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<SupplierSummary>('/suppliers/summary', { params: filter });
      return data;
    }
  });
}

export function useSupplierById(id: string) {
  return useQuery({
    queryKey: KEYS.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<Supplier>(`/suppliers/${id}`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useSupplierContacts(supplierId: string) {
  return useQuery({
    queryKey: KEYS.contacts(supplierId),
    queryFn: async () => {
      const { data } = await httpClient.get<SupplierContact[]>(`/suppliers/${supplierId}/contacts`);
      return data;
    },
    enabled: Boolean(supplierId)
  });
}

export function useSupplierBankAccounts(supplierId: string) {
  return useQuery({
    queryKey: KEYS.bankAccounts(supplierId),
    queryFn: async () => {
      const { data } = await httpClient.get<SupplierBankAccount[]>(`/suppliers/${supplierId}/bank-accounts`);
      return data;
    },
    enabled: Boolean(supplierId)
  });
}

export function useSupplierDocuments(supplierId: string) {
  return useQuery({
    queryKey: KEYS.documents(supplierId),
    queryFn: async () => {
      const { data } = await httpClient.get<SupplierDocument[]>(`/suppliers/${supplierId}/documents`);
      return data;
    },
    enabled: Boolean(supplierId)
  });
}

export function useSupplierOperationalLinks(supplierId: string) {
  return useQuery({
    queryKey: KEYS.links(supplierId),
    queryFn: async () => {
      const { data } = await httpClient.get<SupplierOperationalLink[]>(`/suppliers/${supplierId}/links`);
      return data;
    },
    enabled: Boolean(supplierId)
  });
}

export function useSupplierHistory(supplierId: string) {
  return useQuery({
    queryKey: KEYS.history(supplierId),
    queryFn: async () => {
      const { data } = await httpClient.get<SupplierHistoryEntry[]>(`/suppliers/${supplierId}/history`);
      return data;
    },
    enabled: Boolean(supplierId)
  });
}

export function useExpiringSupplierContracts(filter: ExpiringContractsFilter = {}) {
  return useQuery({
    queryKey: KEYS.contracts.expiring(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<SupplierContract[]>('/suppliers/contracts/expiring', { params: filter });
      return data;
    }
  });
}

export function useCreateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateSupplierInput) => {
      const { data } = await httpClient.post<Supplier>('/suppliers', payload);
      return data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['suppliers'] });
    }
  });
}

export function useUpdateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateSupplierInput & { id: string }) => {
      const { data } = await httpClient.patch<Supplier>(`/suppliers/${id}`, payload);
      return data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.id);
    }
  });
}

export function useDeleteSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await httpClient.delete(`/suppliers/${id}`);
    },
    onSuccess: async (_data, supplierId) => {
      await invalidateSupplierDetail(qc, supplierId);
    }
  });
}

export function useCreateSupplierContract() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ supplierId, ...payload }: CreateSupplierContractInput & { supplierId: string }) => {
      const { data } = await httpClient.post<SupplierContract>(`/suppliers/${supplierId}/contracts`, payload);
      return data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useCreateSupplierContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ supplierId, ...payload }: CreateSupplierContactInput & { supplierId: string }) => {
      const { data } = await httpClient.post<SupplierContact>(`/suppliers/${supplierId}/contacts`, payload);
      return data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useUpdateSupplierContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      supplierId,
      contactId,
      ...payload
    }: UpdateSupplierContactInput & { supplierId: string; contactId: string }) => {
      const { data } = await httpClient.patch<SupplierContact>(`/suppliers/${supplierId}/contacts/${contactId}`, payload);
      return data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useDeleteSupplierContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ supplierId, contactId }: { supplierId: string; contactId: string }) => {
      await httpClient.delete(`/suppliers/${supplierId}/contacts/${contactId}`);
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useCreateSupplierBankAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ supplierId, ...payload }: CreateSupplierBankAccountInput & { supplierId: string }) => {
      const { data } = await httpClient.post<SupplierBankAccount>(`/suppliers/${supplierId}/bank-accounts`, payload);
      return data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useUpdateSupplierBankAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      supplierId,
      bankAccountId,
      ...payload
    }: UpdateSupplierBankAccountInput & { supplierId: string; bankAccountId: string }) => {
      const { data } = await httpClient.patch<SupplierBankAccount>(
        `/suppliers/${supplierId}/bank-accounts/${bankAccountId}`,
        payload
      );
      return data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useDeleteSupplierBankAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ supplierId, bankAccountId }: { supplierId: string; bankAccountId: string }) => {
      await httpClient.delete(`/suppliers/${supplierId}/bank-accounts/${bankAccountId}`);
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useCreateSupplierDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ supplierId, ...payload }: CreateSupplierDocumentInput & { supplierId: string }) => {
      const { data } = await httpClient.post<SupplierDocument>(`/suppliers/${supplierId}/documents`, payload);
      return data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useUpdateSupplierDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      supplierId,
      documentId,
      ...payload
    }: UpdateSupplierDocumentInput & { supplierId: string; documentId: string }) => {
      const { data } = await httpClient.patch<SupplierDocument>(`/suppliers/${supplierId}/documents/${documentId}`, payload);
      return data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useDeleteSupplierDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ supplierId, documentId }: { supplierId: string; documentId: string }) => {
      await httpClient.delete(`/suppliers/${supplierId}/documents/${documentId}`);
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useCreateSupplierOperationalLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ supplierId, ...payload }: CreateSupplierOperationalLinkInput & { supplierId: string }) => {
      const { data } = await httpClient.post<SupplierOperationalLink>(`/suppliers/${supplierId}/links`, payload);
      return data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useUpdateSupplierOperationalLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      supplierId,
      linkId,
      ...payload
    }: UpdateSupplierOperationalLinkInput & { supplierId: string; linkId: string }) => {
      const { data } = await httpClient.patch<SupplierOperationalLink>(`/suppliers/${supplierId}/links/${linkId}`, payload);
      return data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useDeleteSupplierOperationalLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ supplierId, linkId }: { supplierId: string; linkId: string }) => {
      await httpClient.delete(`/suppliers/${supplierId}/links/${linkId}`);
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}

export function useCreateSupplierHistory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ supplierId, ...payload }: CreateSupplierHistoryInput & { supplierId: string }) => {
      const { data } = await httpClient.post<SupplierHistoryEntry>(`/suppliers/${supplierId}/history`, payload);
      return data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateSupplierDetail(qc, variables.supplierId);
    }
  });
}
