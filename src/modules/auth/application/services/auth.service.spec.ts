import {
  BadRequestException,
  UnauthorizedException
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { compare, hash } from 'bcrypt';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../audit/application/services/audit.service';

import { AuthService } from './auth.service';
import { EmailService } from './email.service';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let auditService: AuditService;

  const mockPrismaService: any = {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn()
    },
    $transaction: jest.fn(),
    loginHistory: {
      create: jest.fn(),
      count: jest.fn()
    },
    refreshToken: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn()
    },
    passwordResetToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn()
    }
  };

  const mockJwtService = {
    signAsync: jest.fn(),
    verifyAsync: jest.fn()
  };

  const mockConfigService = {
    get: jest.fn()
  };

  const mockAuditService = {
    register: jest.fn()
  };

  const mockEmailService = {
    sendPasswordResetEmail: jest.fn()
  };

    beforeEach(async () => {
      jest.clearAllMocks();
      mockPrismaService.loginHistory.count.mockResolvedValue(0);

    mockConfigService.get.mockImplementation((key: string) => {
      const config: Record<string, string> = {
        JWT_ACCESS_SECRET: 'test-access-secret-123456789012345678901234567890',
        JWT_REFRESH_SECRET: 'test-refresh-secret-123456789012345678901234567890',
        JWT_EXPIRES_IN: '15m',
        JWT_REFRESH_EXPIRES_IN: '7d',
        PASSWORD_RESET_EXPIRES_MINUTES: '15'
      };
      return config[key];
    });

    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: EmailService, useValue: mockEmailService }
      ]
    }).compile();

    service = module.get<AuthService>(AuthService);
    auditService = module.get<AuditService>(AuditService);
  });

  describe('login', () => {
    const validLoginDto = {
      email: 'user@test.com',
      password: 'Password123!'
    };

    const context = {
      ip: '127.0.0.1',
      userAgent: 'Mozilla/5.0'
    };

    it('should successfully login with valid credentials', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'user@test.com',
        passwordHash: 'hashed-password',
        fullName: 'Test User',
        status: 'ACTIVE',
        mustChangePassword: false,
        deletedAt: null,
        userRoles: [
          {
            role: {
              name: 'USER',
              rolePermissions: [
                {
                  permission: {
                    code: 'USERS_READ'
                  }
                }
              ]
            }
          }
        ]
      };

      (compare as jest.Mock).mockResolvedValue(true);
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockJwtService.signAsync.mockResolvedValueOnce('access-token');
      mockJwtService.signAsync.mockResolvedValueOnce('refresh-token');
      mockPrismaService.refreshToken.create.mockResolvedValue({
        id: 'token-123'
      });

      const result = await service.login(validLoginDto, context);

      expect(result.accessToken).toBe('access-token');
      expect(result.refreshToken).toBe('refresh-token');
      expect(result.user.email).toBe('user@test.com');
      expect(result.user.fullName).toBe('Test User');
      expect(result.user.roles).toContain('USER');
      expect(mockPrismaService.loginHistory.create).toHaveBeenCalled();
      expect(auditService.register).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'AUTH_LOGIN_SUCCESS',
          actorId: 'user-123'
        })
      );
    });

    it('should throw UnauthorizedException when user not found', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.login(validLoginDto, context)).rejects.toThrow(
        UnauthorizedException
      );
      expect(mockPrismaService.loginHistory.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'user@test.com',
            success: false
          })
        })
      );
    });

    it('should throw UnauthorizedException when password is invalid', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'user@test.com',
        passwordHash: 'hashed-password',
        fullName: 'Test User',
        status: 'ACTIVE',
        mustChangePassword: false,
        deletedAt: null,
        userRoles: []
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      (compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login(validLoginDto, context)).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should throw UnauthorizedException when user is inactive', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'user@test.com',
        passwordHash: 'hashed-password',
        fullName: 'Test User',
        status: 'INACTIVE',
        mustChangePassword: false,
        deletedAt: null,
        userRoles: []
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      (compare as jest.Mock).mockResolvedValue(true);

      await expect(service.login(validLoginDto, context)).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should throw UnauthorizedException when user is soft deleted', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'user@test.com',
        passwordHash: 'hashed-password',
        fullName: 'Test User',
        status: 'ACTIVE',
        mustChangePassword: false,
        deletedAt: new Date(),
        userRoles: []
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      (compare as jest.Mock).mockResolvedValue(true);

      await expect(service.login(validLoginDto, context)).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('should include mustChangePassword in token payload when true', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'user@test.com',
        passwordHash: 'hashed-password',
        fullName: 'Test User',
        status: 'ACTIVE',
        mustChangePassword: true,
        deletedAt: null,
        userRoles: [
          {
            role: {
              name: 'ADMIN',
              rolePermissions: []
            }
          }
        ]
      };

      (compare as jest.Mock).mockResolvedValue(true);
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockJwtService.signAsync.mockResolvedValue('token');
      mockPrismaService.refreshToken.create.mockResolvedValue({ id: 'token-123' });

      const result = await service.login(validLoginDto, context);

      expect(result.user.mustChangePassword).toBe(true);
      expect(mockJwtService.signAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          mustChangePassword: true
        }),
        expect.any(Object)
      );
    });
  });

  describe('refresh', () => {
    const context = { ip: '127.0.0.1', userAgent: 'Mozilla/5.0' };

    it('should successfully refresh token with valid refresh token', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'user@test.com',
        fullName: 'Test User',
        status: 'ACTIVE',
        mustChangePassword: false,
        deletedAt: null,
        userRoles: [
          {
            role: {
              name: 'USER',
              rolePermissions: [
                {
                  permission: { code: 'USERS_READ' }
                }
              ]
            }
          }
        ]
      };

      const oldRefreshToken = {
        id: 'old-token-123',
        tokenHash: 'hashed-old-token'
      };

      mockJwtService.verifyAsync.mockResolvedValue({ sub: 'user-123' });
      mockPrismaService.refreshToken.findMany.mockResolvedValue([oldRefreshToken]);
      (compare as jest.Mock).mockResolvedValue(true);
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockJwtService.signAsync
        .mockResolvedValueOnce('new-access-token')
        .mockResolvedValueOnce('new-refresh-token');
      mockPrismaService.refreshToken.update.mockResolvedValue({
        id: 'old-token-123',
        revokedAt: new Date()
      });

      const result = await service.refresh(
        { refreshToken: 'valid-refresh-token' },
        context
      );

      expect(result.accessToken).toBe('new-access-token');
      expect(result.refreshToken).toBe('new-refresh-token');
      expect(mockPrismaService.refreshToken.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'old-token-123' }
        })
      );
    });

    it('should throw UnauthorizedException when refresh token is invalid', async () => {
      mockJwtService.verifyAsync.mockRejectedValue(new Error('Invalid token'));

      await expect(
        service.refresh({ refreshToken: 'invalid-token' }, context)
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when user not found during refresh', async () => {
      mockJwtService.verifyAsync.mockResolvedValue({ sub: 'user-123' });
      mockPrismaService.refreshToken.findMany.mockResolvedValue([
        { id: 'token-id', tokenHash: 'hash' }
      ]);
      (compare as jest.Mock).mockResolvedValue(true);
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.refresh({ refreshToken: 'token' }, context)
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when user is inactive during refresh', async () => {
      const inactiveUser = {
        id: 'user-123',
        status: 'INACTIVE',
        deletedAt: null
      };

      mockJwtService.verifyAsync.mockResolvedValue({ sub: 'user-123' });
      mockPrismaService.refreshToken.findMany.mockResolvedValue([
        { id: 'token-id', tokenHash: 'hash' }
      ]);
      (compare as jest.Mock).mockResolvedValue(true);
      mockPrismaService.user.findUnique.mockResolvedValue(inactiveUser);

      await expect(
        service.refresh({ refreshToken: 'token' }, context)
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('forgotPassword', () => {
    it('should return neutral message when user exists and send email', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'user@test.com'
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.passwordResetToken.create.mockResolvedValue({
        id: 'token-123'
      });
      (hash as jest.Mock).mockResolvedValue('hashed-token');

      await service.forgotPassword({ email: 'user@test.com' });

      expect(mockEmailService.sendPasswordResetEmail).toHaveBeenCalled();
    });

    it('should return same neutral message when user does not exist (anti-enumeration)', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      const result = await service.forgotPassword({ email: 'nonexistent@test.com' });

      expect(result.message).toContain('Se o e-mail existir');
      expect(mockEmailService.sendPasswordResetEmail).not.toHaveBeenCalled();
    });

    it('should create password reset token with correct expiration', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'user@test.com'
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.passwordResetToken.create.mockResolvedValue({
        id: 'token-123'
      });
      (hash as jest.Mock).mockResolvedValue('hashed-secret');

      await service.forgotPassword({ email: 'user@test.com' });

      const createCall = mockPrismaService.passwordResetToken.create.mock.calls[0][0];
      expect(createCall.data.userId).toBe('user-123');
      expect(createCall.data.tokenHash).toBe('hashed-secret');
      expect(createCall.data.expiresAt).toBeInstanceOf(Date);
      expect(createCall.data.expiresAt.getTime()).toBeGreaterThan(Date.now());
    });
  });

  describe('resetPassword', () => {
    it('should successfully reset password with valid token', async () => {
      const mockToken = {
        id: 'token-123',
        userId: 'user-123',
        tokenHash: 'hashed-secret',
        expiresAt: new Date(Date.now() + 3600000),
        usedAt: null
      };

      mockPrismaService.passwordResetToken.findUnique.mockResolvedValue(mockToken);
      (compare as jest.Mock).mockResolvedValue(true);
      (mockPrismaService as any).$transaction.mockResolvedValue([
        { id: 'user-123' },
        { id: 'token-123' }
      ]);
      (hash as jest.Mock).mockResolvedValue('new-hashed-password');

      const result = await service.resetPassword({
        token: 'token.secret',
        newPassword: 'NewPassword123!'
      });

      expect(result).toBeDefined();
      expect((mockPrismaService as any).$transaction).toHaveBeenCalled();
    });

    it('should throw BadRequestException when token is expired', async () => {
      const expiredToken = {
        id: 'token-123',
        userId: 'user-123',
        tokenHash: 'hashed-secret',
        expiresAt: new Date(Date.now() - 3600000),
        usedAt: null
      };

      mockPrismaService.passwordResetToken.findUnique.mockResolvedValue(expiredToken);

      await expect(
        service.resetPassword({
          token: 'token.secret',
          newPassword: 'NewPassword123!'
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when token already used', async () => {
      const usedToken = {
        id: 'token-123',
        userId: 'user-123',
        tokenHash: 'hashed-secret',
        expiresAt: new Date(Date.now() + 3600000),
        usedAt: new Date()
      };

      mockPrismaService.passwordResetToken.findUnique.mockResolvedValue(usedToken);

      await expect(
        service.resetPassword({
          token: 'token.secret',
          newPassword: 'NewPassword123!'
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should hash new password before storing', async () => {
      const mockToken = {
        id: 'token-123',
        userId: 'user-123',
        tokenHash: 'hashed-secret',
        expiresAt: new Date(Date.now() + 3600000),
        usedAt: null
      };

      mockPrismaService.passwordResetToken.findUnique.mockResolvedValue(mockToken);
      (compare as jest.Mock).mockResolvedValue(true);
      (hash as jest.Mock).mockResolvedValue('bcrypted-new-password');
      mockPrismaService.$transaction.mockResolvedValue([
        { id: 'user-123' },
        { id: 'token-123' }
      ]);

      await service.resetPassword({
        token: 'token.secret',
        newPassword: 'NewPassword123!'
      });

      expect(hash).toHaveBeenCalledWith('NewPassword123!', 10);
    });
  });

  describe('logout', () => {
    it('should revoke all refresh tokens when no specific token provided', async () => {
      mockPrismaService.refreshToken.updateMany.mockResolvedValue({ count: 3 });

      await service.logout('user-123');

      expect(mockPrismaService.refreshToken.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            userId: 'user-123',
            revokedAt: null
          }
        })
      );
    });

    it('should revoke specific refresh token when token provided', async () => {
      mockPrismaService.refreshToken.update.mockResolvedValue({
        id: 'token-123',
        revokedAt: new Date()
      });

      await service.logout('user-123', 'specific-token');

      expect(mockPrismaService.refreshToken.update).toHaveBeenCalled();
    });
  });
});
