import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';

export interface DispatchAssignment {
  id: string;
  serviceOrderId: string;
  technicianId: string;
  teamId?: string | null;
  status: 'PENDING' | 'DISPATCHED' | 'IN_TRANSIT' | 'ON_SITE' | 'COMPLETED' | 'CANCELED';
  dispatchedAt?: string | null;
  arrivedAt?: string | null;
  completedAt?: string | null;
  notes?: string | null;
  serviceOrder?: {
    orderNumber: number;
    title: string;
    priority: string;
    client?: { name: string; address?: string } | null;
  } | null;
  technician?: {
    fullName: string;
    phone?: string;
  } | null;
}

export interface DispatchFilter {
  status?: string;
  technicianId?: string;
  date?: string;
  page?: number;
  limit?: number;
}

export const dispatchQueryKeys = {
  list: (p: object) => ['dispatch', p] as const,
  detail: (id: string) => ['dispatch', id] as const,
};

export function useDispatchList(filter: DispatchFilter) {
  return useQuery({
    queryKey: dispatchQueryKeys.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<{ items: DispatchAssignment[]; total: number }>('/dispatch', { params: filter });
      return data;
    }
  });
}

export function useDispatchById(id: string) {
  return useQuery({
    queryKey: dispatchQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<DispatchAssignment>(`/dispatch/${id}`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useDispatchTechnician() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { serviceOrderId: string; technicianId: string; teamId?: string }) => {
      const { data } = await httpClient.post<DispatchAssignment>('/dispatch', payload);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['dispatch'] });
      void qc.invalidateQueries({ queryKey: ['schedules'] });
    }
  });
}

export function useUpdateDispatchStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status: string; notes?: string }) => {
      const { data } = await httpClient.patch(`/dispatch/${id}`, { status, notes });
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['dispatch'] });
    }
  });
}
