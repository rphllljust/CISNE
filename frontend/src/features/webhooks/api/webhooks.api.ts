import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import type { PaginatedResult } from '@/shared/types/pagination';

export interface WebhookSubscription {
  id: string;
  eventType: string;
  targetUrl: string;
  secret?: string | null;
  isActive: boolean;
  timeoutSeconds: number;
  maxRetries: number;
  lastTriggeredAt?: string | null;
  lastSuccessAt?: string | null;
  lastFailureAt?: string | null;
  failureCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WebhookFilter {
  page?: number;
  limit?: number;
  eventType?: string;
  isActive?: boolean;
}

export interface CreateWebhookInput {
  eventType: string;
  targetUrl: string;
  secret?: string;
  isActive?: boolean;
  timeoutSeconds?: number;
  maxRetries?: number;
}

export interface UpdateWebhookInput {
  id: string;
  eventType?: string;
  targetUrl?: string;
  secret?: string;
  isActive?: boolean;
  timeoutSeconds?: number;
  maxRetries?: number;
}

export const webhookQueryKeys = {
  list: (p: object) => ['webhooks', p] as const,
  detail: (id: string) => ['webhooks', id] as const,
  logs: (id: string, p: object) => ['webhooks', 'logs', id, p] as const,
};

export function useWebhooks(filter: WebhookFilter) {
  return useQuery({
    queryKey: webhookQueryKeys.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<PaginatedResult<WebhookSubscription>>('/webhooks', { params: filter });
      return data;
    }
  });
}

export function useWebhookById(id: string) {
  return useQuery({
    queryKey: webhookQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<WebhookSubscription>(`/webhooks/${id}`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useCreateWebhook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateWebhookInput) => {
      const { data } = await httpClient.post<WebhookSubscription>('/webhooks', payload);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['webhooks'] });
    }
  });
}

export function useUpdateWebhook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateWebhookInput) => {
      const { data } = await httpClient.patch<WebhookSubscription>(`/webhooks/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['webhooks'] });
    }
  });
}

export function useDeleteWebhook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await httpClient.delete(`/webhooks/${id}`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['webhooks'] });
    }
  });
}

export function useTestWebhook() {
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await httpClient.post(`/webhooks/${id}/test`);
      return data;
    }
  });
}
