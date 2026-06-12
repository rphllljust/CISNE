import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import { queryKeys } from '@/shared/constants/query-keys';
import type { PaginatedResult } from '@/shared/types/pagination';

export type NotificationReadState = 'UNREAD' | 'READ' | 'ARCHIVED' | 'EXPIRED' | 'ACTION_PENDING' | 'RESOLVED';
export type NotificationSeverity = 'INFO' | 'ATTENTION' | 'ALERT' | 'CRITICAL';
export type NotificationPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  category?: string | null;
  module?: string | null;
  priority: NotificationPriority;
  severity: NotificationSeverity;
  status: NotificationReadState;
  deliveryStatus?: string;
  recipientUserId?: string | null;
  recipientRole?: string | null;
  relatedEntity?: string | null;
  relatedEntityId?: string | null;
  actionUrl?: string | null;
  metadata?: Record<string, unknown> | null;
  payload?: Record<string, unknown> | null;
  actionRequired?: boolean;
  readAt?: string | null;
  archivedAt?: string | null;
  resolvedAt?: string | null;
  expiresAt?: string | null;
  sentAt?: string | null;
  createdById?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface NotificationSummary {
  total: number;
  unread: number;
  critical: number;
  slaAlerts: number;
  operational: number;
  financial: number;
  fiscal: number;
  securityGovernance: number;
  maintenance: number;
  contracts: number;
  last24h: number;
  serviceInProgress: number;
  filteredTotal: number;
}

export interface NotificationPreferenceItem {
  id?: string | null;
  userId: string;
  module: string;
  type: string;
  enabled: boolean;
  receiveInApp: boolean;
  receiveEmail: boolean;
  receiveCriticalOnly: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface NotificationFilter {
  page?: number;
  limit?: number;
  sort?: string;
  search?: string;
  type?: string;
  module?: string;
  category?: string;
  priority?: NotificationPriority;
  severity?: NotificationSeverity;
  status?: NotificationReadState;
  recipientUserId?: string;
  recipientRole?: string;
  relatedEntity?: string;
  relatedEntityId?: string;
  unreadOnly?: boolean;
  criticalOnly?: boolean;
  actionPendingOnly?: boolean;
  startDate?: string;
  endDate?: string;
}

const defaultFilter: Required<Pick<NotificationFilter, 'page' | 'limit'>> = { page: 1, limit: 20 };

async function fetchNotifications(params: NotificationFilter): Promise<PaginatedResult<NotificationItem>> {
  const { data } = await httpClient.get<PaginatedResult<NotificationItem>>('/notifications', {
    params: { ...defaultFilter, ...params }
  });

  return data;
}

export function useNotifications(params: NotificationFilter = defaultFilter) {
  return useQuery({
    queryKey: queryKeys.notifications(params),
    queryFn: () => fetchNotifications(params),
    refetchInterval: 30_000
  });
}

async function fetchNotificationSummary(params: NotificationFilter = {}): Promise<NotificationSummary> {
  const { data } = await httpClient.get<NotificationSummary>('/notifications/summary', {
    params
  });

  return data;
}

export function useNotificationSummary(params: NotificationFilter = {}) {
  return useQuery({
    queryKey: queryKeys.notificationsSummary(params),
    queryFn: () => fetchNotificationSummary(params),
    refetchInterval: 30_000
  });
}

async function fetchUnreadCount(params: NotificationFilter = {}): Promise<{ unreadCount: number }> {
  const { data } = await httpClient.get<{ unreadCount: number }>('/notifications/unread-count', {
    params
  });
  return data;
}

export function useUnreadNotificationCount(params: NotificationFilter = {}) {
  return useQuery({
    queryKey: queryKeys.notificationsUnreadCount(params),
    queryFn: () => fetchUnreadCount(params),
    refetchInterval: 15_000
  });
}

async function fetchNotificationDetail(id: string): Promise<NotificationItem> {
  const { data } = await httpClient.get<NotificationItem>(`/notifications/${id}`);
  return data;
}

export function useNotificationDetail(id?: string) {
  return useQuery({
    queryKey: id ? queryKeys.notificationDetail(id) : ['notifications', 'detail', 'empty'] as const,
    queryFn: () => fetchNotificationDetail(id ?? ''),
    enabled: Boolean(id)
  });
}

async function fetchNotificationPreferences(): Promise<{ userId: string; preferences: NotificationPreferenceItem[] }> {
  const { data } = await httpClient.get<{ userId: string; preferences: NotificationPreferenceItem[] }>(
    '/notifications/preferences'
  );
  return data;
}

export function useNotificationPreferences() {
  return useQuery({
    queryKey: queryKeys.notificationPreferences,
    queryFn: fetchNotificationPreferences
  });
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  await httpClient.patch(`/notifications/${notificationId}/read`);
}

export async function markNotificationAsUnread(notificationId: string): Promise<void> {
  await httpClient.patch(`/notifications/${notificationId}/unread`);
}

export async function markAllNotificationsAsRead(): Promise<void> {
  await httpClient.patch('/notifications/mark-all-read');
}

export async function archiveNotification(notificationId: string): Promise<void> {
  await httpClient.patch(`/notifications/${notificationId}/archive`);
}

export async function updateNotificationPreferences(preferences: NotificationPreferenceItem[]): Promise<void> {
  await httpClient.patch('/notifications/preferences', { preferences });
}

export function useMarkNotificationAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markNotificationAsRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  });
}

export function useMarkAllNotificationsAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsAsRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  });
}
