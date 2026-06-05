import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import type { PaginatedResult } from '@/shared/types/pagination';

export type ContractStatus = 'DRAFT' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'CANCELED';
export type BillingFrequency = 'MONTHLY' | 'BIMONTHLY' | 'QUARTERLY' | 'ANNUAL';

export interface Contract {
  id: string;
  code: string;
  title: string;
  clientId: string;
  status: ContractStatus;
  billingFrequency?: BillingFrequency | null;
  monthlyValue?: number | null;
  nextBillingDate?: string | null;
  generateNfse?: boolean;
  generateBoleto?: boolean;
  serviceTypeId?: string | null;
  startDate: string;
  endDate?: string | null;
  serviceScope?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  client?: {
    id: string;
    name: string;
    taxId: string;
  } | null;
}

export interface ContractFilter {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export interface CreateContractInput {
  code: string;
  title: string;
  clientId: string;
  status?: ContractStatus;
  billingFrequency?: BillingFrequency;
  monthlyValue?: number;
  generateNfse?: boolean;
  generateBoleto?: boolean;
  serviceTypeId?: string;
  startDate: string;
  endDate?: string;
  serviceScope?: string;
  notes?: string;
}

export interface UpdateContractInput extends Partial<CreateContractInput> {
  id: string;
}

export const contractQueryKeys = {
  list: (p: object) => ['contracts', p] as const,
  detail: (id: string) => ['contracts', id] as const,
};

export function useContracts(filter: ContractFilter) {
  return useQuery({
    queryKey: contractQueryKeys.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<PaginatedResult<Contract>>('/contracts', { params: filter });
      return data;
    }
  });
}

export function useContractById(id: string) {
  return useQuery({
    queryKey: contractQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<Contract>(`/contracts/${id}`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useCreateContract() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateContractInput) => {
      const { data } = await httpClient.post<Contract>('/contracts', payload);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['contracts'] });
    }
  });
}

export function useUpdateContract() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateContractInput) => {
      const { data } = await httpClient.patch<Contract>(`/contracts/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['contracts'] });
    }
  });
}

export function useCancelContract() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await httpClient.delete(`/contracts/${id}`);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['contracts'] });
    }
  });
}
