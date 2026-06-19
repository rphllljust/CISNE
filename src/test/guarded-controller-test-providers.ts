import { Reflector } from '@nestjs/core';

import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuditService } from '../modules/audit/application/services/audit.service';
import { NotificationsService } from '../modules/notifications/application/services/notifications.service';

export function createGuardedControllerTestProviders() {
  const guardMock = {
    canActivate: jest.fn().mockReturnValue(true)
  };

  const reflectorMock = {
    getAllAndOverride: jest.fn()
  };

  const auditServiceMock = {
    register: jest.fn()
  };

  const notificationsServiceMock = {
    createInternalNotification: jest.fn()
  };

  return {
    guardMock,
    reflectorMock,
    auditServiceMock,
    notificationsServiceMock,
    providers: [
      { provide: JwtAuthGuard, useValue: guardMock },
      { provide: RolesGuard, useValue: guardMock },
      { provide: Reflector, useValue: reflectorMock },
      { provide: AuditService, useValue: auditServiceMock },
      { provide: NotificationsService, useValue: notificationsServiceMock }
    ]
  };
}
