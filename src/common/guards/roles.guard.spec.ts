import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';

import { AuditService } from '../../modules/audit/application/services/audit.service';
import { NotificationsService } from '../../modules/notifications/application/services/notifications.service';

import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;

  const mockReflector = {
    getAllAndOverride: jest.fn()
  };
  const mockAuditService = {
    register: jest.fn()
  };
  const mockNotificationsService = {
    createInternalNotification: jest.fn()
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        RolesGuard,
        { provide: Reflector, useValue: mockReflector },
        { provide: AuditService, useValue: mockAuditService },
        { provide: NotificationsService, useValue: mockNotificationsService }
      ]
    }).compile();

    guard = module.get<RolesGuard>(RolesGuard);
  });

  const createMockExecutionContext = (user: Record<string, unknown> = {}) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({
          user
        })
      }),
      getHandler: () => ({}),
      getClass: () => class TestClass {}
    }) as unknown as any;

  describe('canActivate', () => {
    it('should allow access when no roles are required', () => {
      mockReflector.getAllAndOverride.mockReturnValue(undefined);

      const context = createMockExecutionContext({ roles: ['USER'] });

      expect(guard.canActivate(context)).toBe(true);
      expect(mockReflector.getAllAndOverride).toHaveBeenCalled();
    });

    it('should allow access when user has required role', () => {
      mockReflector.getAllAndOverride.mockReturnValue(['SUPER_ADMIN']);

      const context = createMockExecutionContext({
        roles: ['SUPER_ADMIN', 'USER']
      });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('should allow access when user has one of multiple required roles', () => {
      mockReflector.getAllAndOverride.mockReturnValue([
        'SUPER_ADMIN',
        'SUPERVISOR'
      ]);

      const context = createMockExecutionContext({
        roles: ['SUPERVISOR']
      });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('should deny access when user lacks required role', () => {
      mockReflector.getAllAndOverride.mockReturnValue(['SUPER_ADMIN']);

      const context = createMockExecutionContext({
        roles: ['USER']
      });

      expect(guard.canActivate(context)).toBe(false);
    });

    it('should deny access when user has no roles', () => {
      mockReflector.getAllAndOverride.mockReturnValue(['SUPER_ADMIN']);

      const context = createMockExecutionContext({
        roles: []
      });

      expect(guard.canActivate(context)).toBe(false);
    });

    it('should deny access when user object has no roles array', () => {
      mockReflector.getAllAndOverride.mockReturnValue(['SUPER_ADMIN']);

      const context = createMockExecutionContext({
        id: 'user-123',
        email: 'user@test.com'
      });

      expect(guard.canActivate(context)).toBe(false);
    });

    it('should allow access when user has matching role among multiple required roles', () => {
      mockReflector.getAllAndOverride.mockReturnValue([
        'SUPER_ADMIN',
        'SUPERUSER',
        'SUPERVISOR'
      ]);

      const context = createMockExecutionContext({
        roles: ['SUPERVISOR', 'USER']
      });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('should be case-sensitive when comparing normalized roles', () => {
      mockReflector.getAllAndOverride.mockReturnValue(['SUPER_ADMIN']);

      const context = createMockExecutionContext({
        roles: ['super_admin']
      });

      expect(guard.canActivate(context)).toBe(false);
    });

    it('should allow access when required roles list is empty', () => {
      mockReflector.getAllAndOverride.mockReturnValue([]);

      const context = createMockExecutionContext({
        roles: ['SUPER_ADMIN']
      });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('should handle user with multiple roles correctly', () => {
      mockReflector.getAllAndOverride.mockReturnValue(['SUPER_ADMIN']);

      const context = createMockExecutionContext({
        roles: ['USER', 'SUPERVISOR', 'SUPER_ADMIN']
      });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('should treat legacy aliases as canonical roles', () => {
      mockReflector.getAllAndOverride.mockReturnValue(['SUPER_ADMIN']);

      const context = createMockExecutionContext({
        roles: ['ADMIN']
      });

      expect(guard.canActivate(context)).toBe(true);
    });
  });
});
