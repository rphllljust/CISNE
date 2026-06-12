import { AsyncLocalStorage } from 'node:async_hooks';

import { Injectable } from '@nestjs/common';

export interface AuditRequestUserContext {
  id?: string;
  fullName?: string;
  email?: string;
  roles?: string[];
}

export interface AuditRequestContext {
  requestId?: string;
  method?: string;
  path?: string;
  ip?: string;
  userAgent?: string;
  user?: AuditRequestUserContext;
}

@Injectable()
export class AuditRequestContextService {
  private readonly storage = new AsyncLocalStorage<AuditRequestContext>();

  enter(context: AuditRequestContext): void {
    this.storage.enterWith(context);
  }

  get(): AuditRequestContext | undefined {
    return this.storage.getStore();
  }
}
