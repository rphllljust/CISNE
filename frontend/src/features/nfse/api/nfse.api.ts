import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import type { PaginatedResult } from '@/shared/types/pagination';

export type NfseStatus = 'RASCUNHO' | 'EMITIDA' | 'CANCELADA' | 'REJEITADA_SEFAZ' | 'PENDENTE_SEFAZ';

export interface Nfse {
  id: string;
  numero?: number | null;
  serie: string;
  dataEmissao: string;
  statusNfse: NfseStatus;
  codigoVerificacao?: string | null;
  valorServicos: number;
  valorIss: number;
  aliquotaIss: number;
  tomadorCpfCnpj: string;
  tomadorRazaoSocial?: string | null;
  codigoServico: string;
  prestadorCnpj: string;
  discriminacao: string;
  urlNfse?: string | null;
  serviceOrderId?: string | null;
  invoiceId?: string | null;
  createdAt: string;
}

export interface NfseFilter {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export const nfseQueryKeys = {
  list: (p: object) => ['nfse', p] as const,
  detail: (id: string) => ['nfse', id] as const,
};

export function useNfseList(filter: NfseFilter) {
  return useQuery({
    queryKey: nfseQueryKeys.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<PaginatedResult<Nfse>>('/nfse', { params: filter });
      return data;
    }
  });
}

export function useNfseById(id: string) {
  return useQuery({
    queryKey: nfseQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<Nfse>(`/nfse/${id}`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useEmitirNfse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { serviceOrderId: string; invoiceId: string }) => {
      const { data } = await httpClient.post<Nfse>('/nfse/emitir', payload);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['nfse'] });
    }
  });
}

export function useConsultarNfse() {
  return useMutation({
    mutationFn: async (nfseId: string) => {
      const { data } = await httpClient.get(`/nfse/consultar/${nfseId}`);
      return data;
    }
  });
}

export function useCancelarNfse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, motivo }: { id: string; motivo: string }) => {
      const { data } = await httpClient.delete(`/nfse/${id}`, {
        params: { motivo }
      });
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['nfse'] });
    }
  });
}
