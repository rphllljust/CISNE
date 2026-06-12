import { useQuery } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import { queryKeys } from '@/shared/constants/query-keys';
import { cleanParams } from '@/shared/lib/api-params';
import type { PaginatedResult } from '@/shared/types/pagination';

export interface AuditActor {
  id: string;
  fullName: string;
  email: string;
}

export interface AuditLogItem {
  id: string;
  eventId?: string;
  action: string;
  actionType?: string;
  module?: string | null;
  resource: string;
  entityName?: string | null;
  entityId?: string | null;
  description?: string | null;
  resourceId: string | null;
  severity: string;
  status?: string;
  createdAt: string;
  before?: Record<string, unknown> | null;
  oldValues?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  changedFields?: unknown;
  metadata?: Record<string, unknown> | null;
  reason?: string | null;
  errorMessage?: string | null;
  ip?: string | null;
  ipAddress?: string | null;
  requestMethod?: string | null;
  requestPath?: string | null;
  userAgent?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  userRole?: string | null;
  actorId?: string | null;
  actor: AuditActor | null;
}

export interface AuditLogFilter {
  page?: number;
  limit?: number;
  search?: string;
  action?: string;
  actionType?: string;
  module?: string;
  entityName?: string;
  entityId?: string;
  resource?: string;
  severity?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  actorEmail?: string;
  userName?: string;
  userRole?: string;
  ip?: string;
  requestPath?: string;
  userAgent?: string;
  sort?: string;
}

export interface AuditSummary {
  total: number;
  uniqueActors: number;
  last24Hours: number;
  criticalEvents: number;
  securityEvents: number;
  administrativeEvents: number;
  loginFailures: number;
  accessDenied: number;
  permissionChanges: number;
  deletions: number;
  bySeverity: Array<{ severity: string; total: number }>;
  byStatus: Array<{ status: string; total: number }>;
  topModules: Array<{ module: string; total: number }>;
  topActions: Array<{ action: string; total: number }>;
}

export function useAuditLogs(filter: AuditLogFilter) {
  return useQuery({
    queryKey: queryKeys.auditLogs(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<PaginatedResult<AuditLogItem>>('/audit-logs', {
        params: cleanParams(filter)
      });
      return data;
    }
  });
}

export function useAuditLogSummary(filter: AuditLogFilter) {
  return useQuery({
    queryKey: queryKeys.auditLogSummary(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<AuditSummary>('/audit-logs/summary', {
        params: cleanParams(filter)
      });
      return data;
    }
  });
}

export function useAuditLogDetail(id: string | null) {
  return useQuery({
    queryKey: id ? queryKeys.auditLogDetail(id) : ['audit-logs', 'detail', 'empty'] as const,
    queryFn: async () => {
      if (!id) {
        return null;
      }

      const { data } = await httpClient.get<AuditLogItem>(`/audit-logs/${id}`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export async function exportAuditLogsCsv(filter: AuditLogFilter): Promise<string> {
  const { data } = await httpClient.get<string>('/audit-logs/export', {
    params: cleanParams(filter),
    responseType: 'text'
  });
  return data;
}
