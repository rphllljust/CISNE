import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import { cleanParams } from '@/shared/lib/api-params';

export interface Gloss {
  id: string;
  motivo: string;
  valorCobrado: number;
  valorAprovado: number;
  status: 'PENDENTE' | 'APROVADA';
  measurementId: string;
  dataCriacao: string;
  createdAt: string;
}

export interface CreateGlossDTO {
  motivo: string;
  valorCobrado: number;
  measurementId: string;
}

export interface UpdateGlossDTO {
  valorAprovado: number;
}

export interface ApproveGlossDTO {
  valorAprovado: number;
}

export interface GlossFilter {
  status?: string;
  page?: number;
  limit?: number;
}

const glossQueryKeys = {
  list: (params: GlossFilter) => ['gloss', params] as const,
  detail: (id: string) => ['gloss', id] as const,
};

export function useGlosses(filter: GlossFilter = {}) {
  return useQuery({
    queryKey: glossQueryKeys.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<{ items: Gloss[]; total: number }>('/gloss', {
        params: cleanParams(filter),
      });
      return data;
    },
  });
}

export function useGlossById(id: string) {
  return useQuery({
    queryKey: glossQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<Gloss>(`/gloss/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateGloss() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateGlossDTO) => {
      const { data: result } = await httpClient.post<Gloss>('/gloss', data);
      return result;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['gloss'] });
    },
  });
}

export function useUpdateGloss() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateGlossDTO }) => {
      const { data: result } = await httpClient.put<Gloss>(`/gloss/${id}`, data);
      return result;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['gloss'] });
    },
  });
}

export function useApproveGloss() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ApproveGlossDTO }) => {
      const { data: result } = await httpClient.post<Gloss>(`/gloss/${id}/approve`, data);
      return result;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['gloss'] });
    },
  });
}
