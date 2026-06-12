import { CanActivate, ExecutionContext, Injectable, Optional } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { AuditService } from '../../modules/audit/application/services/audit.service';
import { NotificationsService } from '../../modules/notifications/application/services/notifications.service';
import { ROLES_KEY } from '../decorators/roles.decorator';

const ROLE_ALIASES: Record<string, string> = {
  ADMIN: 'SUPER_ADMIN',
  MANAGER: 'OPERATIONS_MANAGER',
  OPERACOES_MANAGER: 'OPERATIONS_MANAGER',
  FINANCIAL_MANAGER: 'OPERATIONS_MANAGER'
};

function normalizeRole(role: string): string {
  return ROLE_ALIASES[role] ?? role;
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auditService: AuditService,
    @Optional() private readonly notificationsService?: NotificationsService
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      user?: { sub?: string; fullName?: string; email?: string; roles?: string[] };
      method?: string;
      originalUrl?: string;
      ip?: string;
      headers?: Record<string, string | undefined>;
    }>();
    const userRoles = (request.user?.roles ?? []).map(normalizeRole);
    const normalizedRequiredRoles = requiredRoles.map(normalizeRole);

    const allowed = normalizedRequiredRoles.some((role) => userRoles.includes(role));

    if (!allowed) {
      const deniedAt = new Date().toISOString().slice(0, 10);
      void this.auditService.register({
        actorId: request.user?.sub,
        userName: request.user?.fullName,
        userEmail: request.user?.email,
        userRole: request.user?.roles?.[0],
        action: 'ACCESS_DENIED',
        actionType: 'SECURITY',
        resource: context.getClass().name,
        module: context.getClass().name,
        status: 'DENIED',
        severity: 'ERROR',
        reason: `Required roles: ${normalizedRequiredRoles.join(', ')}`,
        ip: request.ip ?? request.headers?.['x-forwarded-for'] ?? undefined,
        userAgent: request.headers?.['user-agent'],
        requestMethod: request.method,
        requestPath: request.originalUrl,
        metadata: {
          requiredRoles: normalizedRequiredRoles,
          userRoles
        }
      });

      void this.notificationsService?.createInternalNotification({
        userId: null,
        recipientRole: 'SUPER_ADMIN',
        type: 'ACCESS_DENIED',
        module: 'audit',
        category: 'GOVERNANCE',
        priority: 'CRITICAL',
        severity: 'CRITICAL',
        relatedEntity: 'security_event',
        relatedEntityId: request.originalUrl ?? context.getClass().name,
        actionUrl: request.originalUrl,
        actionRequired: true,
        dedupeKey: `access-denied:${request.user?.sub ?? 'anonymous'}:${request.originalUrl ?? context.getClass().name}:${deniedAt}`,
        title: 'Tentativa de acesso negada',
        message: `Acesso negado em ${request.originalUrl ?? context.getClass().name}. Roles necessarias: ${normalizedRequiredRoles.join(', ')}`,
        payload: {
          requiredRoles: normalizedRequiredRoles,
          userRoles,
          userEmail: request.user?.email,
          path: request.originalUrl
        }
      });
    }

    return allowed;
  }
}
