import type { AuditRequestContext } from './audit-request-context.service';

export interface CreateAuditLogInput {
  actorId?: string;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  action: string;
  actionType?: string;
  module?: string;
  resource: string;
  resourceId?: string;
  entityName?: string;
  entityId?: string;
  description?: string;
  before?: Record<string, unknown>;
  oldValues?: Record<string, unknown>;
  after?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  changedFields?: string[] | Record<string, unknown> | null;
  metadata?: Record<string, unknown>;
  status?: 'SUCCESS' | 'FAILED' | 'DENIED';
  reason?: string;
  errorMessage?: string;
  ip?: string;
  ipAddress?: string;
  userAgent?: string;
  requestMethod?: string;
  requestPath?: string;
  request?: AuditRequestContext;
  severity?: 'INFO' | 'WARN' | 'ERROR';
}
