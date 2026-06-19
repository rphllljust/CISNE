import type { JwtUserPayload } from '../modules/auth/domain/interfaces/jwt-user-payload.interface';

export function createPrismaServiceMock() {
  return {
    $transaction: jest.fn()
  } as any;
}

export function createAuditServiceMock() {
  return {
    register: jest.fn()
  };
}

export function createAuditRequestContextMock() {
  return {
    get: jest.fn()
  };
}

export function createTestActor(overrides: Partial<JwtUserPayload> = {}): JwtUserPayload {
  return {
    sub: 'user-123',
    email: 'admin@test.local',
    fullName: 'Admin User',
    status: 'ACTIVE',
    mustChangePassword: false,
    roles: ['SUPER_ADMIN'],
    permissions: [],
    ...overrides
  };
}
