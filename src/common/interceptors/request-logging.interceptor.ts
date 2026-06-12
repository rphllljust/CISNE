import { randomUUID } from 'node:crypto';

import { Injectable, Logger, NestInterceptor, type CallHandler, type ExecutionContext } from '@nestjs/common';
import { Observable, tap } from 'rxjs';

import { AuditRequestContextService } from '../../modules/audit/application/services/audit-request-context.service';

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestLoggingInterceptor.name);
  private readonly sensitiveKeys = ['password', 'token', 'secret', 'authorization'];

  constructor(private readonly auditRequestContext: AuditRequestContextService) {}

  private sanitizeBody(body: unknown): unknown {
    if (!body || typeof body !== 'object') return body;
    const source = body as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(source)) {
      result[key] = this.sensitiveKeys.some((s) => key.toLowerCase().includes(s))
        ? '[REDACTED]'
        : value;
    }
    return result;
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const now = Date.now();
    const request = context.switchToHttp().getRequest<{
      method: string;
      originalUrl: string;
      headers: Record<string, string | undefined>;
      body?: unknown;
      ip?: string;
      user?: { sub: string; fullName?: string; email?: string; roles?: string[] };
    }>();
    const response = context.switchToHttp().getResponse<{ statusCode: number; setHeader: (k: string, v: string) => void }>();
    const requestId = request.headers['x-request-id'] ?? randomUUID();
    response.setHeader('x-request-id', requestId);
    this.auditRequestContext.enter({
      requestId,
      method: request.method,
      path: request.originalUrl,
      ip: request.ip ?? request.headers['x-forwarded-for'] ?? undefined,
      userAgent: request.headers['user-agent'],
      user: request.user
        ? {
            id: request.user.sub,
            fullName: request.user.fullName,
            email: request.user.email,
            roles: request.user.roles
          }
        : undefined
    });

    return next.handle().pipe(
      tap({
        next: () => {
          this.logger.log({
            event: 'http_request_completed',
            requestId,
            method: request.method,
            route: request.originalUrl,
            statusCode: response.statusCode,
            durationMs: Date.now() - now,
            userId: request.user?.sub,
            payload: this.sanitizeBody(request.body)
          });
        },
        error: (error: unknown) => {
          const err = error as { message?: string; name?: string };
          this.logger.error({
            event: 'http_request_failed',
            requestId,
            method: request.method,
            route: request.originalUrl,
            statusCode: response.statusCode,
            durationMs: Date.now() - now,
            userId: request.user?.sub,
            errorName: err?.name,
            errorMessage: err?.message
          });
        }
      })
    );
  }
}
