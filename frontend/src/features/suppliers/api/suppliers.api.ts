import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import type { PaginatedResult } from '@/shared/types/pagination';

export type SupplierContractStatus = 'DRAFT' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'CANCELED';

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
  };
}

export interface Supplier {
  id: string;
  name: string;
  legalName?: string | null;
  taxId: string;
  email?: string | null;
  phone?: string | null;
  contactName?: string | null;
  notes?: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  contracts?: SupplierContract[];
  assets?: Array<{
    id: string;
    code: string;
    name: string;
    status: string;
    active: boolean;
    createdAt: string;
  }>;
}

export interface SuppliersFilter {
  page?: number;
  limit?: number;
  search?: string;
  active?: boolean;
}

export interface CreateSupplierInput {
  name: string;
  legalName?: string;
  taxId: string;
  email?: string;
  phone?: string;
  contactName?: string;
  notes?: string;
  active?: boolean;
}

export interface UpdateSupplierInput {
  name?: string;
  legalName?: string;
  taxId?: string;
  email?: string;
  phone?: string;
  contactName?: string;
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

export interface ExpiringContractsFilter {
  daysAhead?: number;
}

const KEYS = {
  list: (params: object) => ['suppliers', params] as const,
  detail: (id: string) => ['suppliers', id] as const,
  expiringContracts: (params: object) => ['suppliers', 'contracts', 'expiring', params] as const
};

export function useSuppliers(filter: SuppliersFilter) {
  return useQuery({
    queryKey: KEYS.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<PaginatedResult<Supplier>>('/suppliers', { params: filter });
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

export function useExpiringSupplierContracts(filter: ExpiringContractsFilter = {}) {
  return useQuery({
    queryKey: KEYS.expiringContracts(filter),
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
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['suppliers'] });
    }
  });
}

export function useDeleteSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await httpClient.delete(`/suppliers/${id}`);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['suppliers'] });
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
      await qc.invalidateQueries({ queryKey: ['suppliers'] });
      await qc.invalidateQueries({ queryKey: KEYS.detail(variables.supplierId) });
      await qc.invalidateQueries({ queryKey: ['suppliers', 'contracts', 'expiring'] });
    }
  });
}
