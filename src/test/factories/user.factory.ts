import { UserStatus } from '@prisma/client';

interface UserFactoryOptions {
  id?: string;
  email?: string;
  fullName?: string;
  status?: UserStatus;
  mustChangePassword?: boolean;
  deletedAt?: Date | null;
  passwordHash?: string;
  userRoles?: any[];
}

export function makeUser(overrides?: UserFactoryOptions) {
  return {
    id: 'user-' + Math.random().toString(36).substring(7),
    email: 'user@test.com',
    fullName: 'Test User',
    phone: null,
    avatarUrl: null,
    jobTitle: null,
    department: null,
    status: UserStatus.ACTIVE,
    mustChangePassword: false,
    deletedAt: null,
    passwordHash: '$2b$10$abcdefghijklmnopqrstuvwxyz',
    createdAt: new Date(),
    updatedAt: new Date(),
    userRoles: [],
    ...overrides
  };
}

export function makeUserWithRoles(roles: string[] = ['ADMIN'], overrides?: UserFactoryOptions) {
  return makeUser({
    userRoles: roles.map((roleName) => ({
      userId: overrides?.id || 'user-id',
      roleId: `role-${roleName}`,
      assignedAt: new Date(),
      role: {
        id: `role-${roleName}`,
        name: roleName,
        description: `${roleName} role`,
        isSystem: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        rolePermissions: [
          {
            roleId: `role-${roleName}`,
            permissionId: `perm-${roleName.toLowerCase()}`,
            permission: {
              id: `perm-${roleName.toLowerCase()}`,
              code: `${roleName}_READ`,
              description: `Can read ${roleName}`,
              createdAt: new Date(),
              updatedAt: new Date()
            }
          }
        ]
      }
    })),
    ...overrides
  });
}
