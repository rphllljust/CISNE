import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { storageKeys } from '@/shared/constants/storage-keys';
import { tokenStorage } from './token-storage';

describe('tokenStorage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('setTokens', () => {
    it('should store access token in localStorage', () => {
      const tokens = {
        accessToken: 'test-access-token-123',
        refreshToken: 'test-refresh-token-456'
      };

      tokenStorage.setTokens(tokens);

      expect(localStorage.getItem(storageKeys.accessToken)).toBe(tokens.accessToken);
    });

    it('should store refresh token in localStorage', () => {
      const tokens = {
        accessToken: 'test-access-token-123',
        refreshToken: 'test-refresh-token-456'
      };

      tokenStorage.setTokens(tokens);

      expect(localStorage.getItem(storageKeys.refreshToken)).toBe(tokens.refreshToken);
    });

    it('should overwrite existing tokens', () => {
      tokenStorage.setTokens({
        accessToken: 'old-access-token',
        refreshToken: 'old-refresh-token'
      });

      tokenStorage.setTokens({
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token'
      });

      expect(localStorage.getItem(storageKeys.accessToken)).toBe('new-access-token');
      expect(localStorage.getItem(storageKeys.refreshToken)).toBe('new-refresh-token');
    });
  });

  describe('getAccessToken', () => {
    it('should retrieve access token after setTokens', () => {
      const tokens = {
        accessToken: 'my-access-token',
        refreshToken: 'my-refresh-token'
      };

      tokenStorage.setTokens(tokens);

      expect(tokenStorage.getAccessToken()).toBe('my-access-token');
    });

    it('should return null when no token is stored', () => {
      expect(tokenStorage.getAccessToken()).toBeNull();
    });

    it('should return null after clearTokens', () => {
      tokenStorage.setTokens({
        accessToken: 'test-token',
        refreshToken: 'refresh-token'
      });

      tokenStorage.clearTokens();

      expect(tokenStorage.getAccessToken()).toBeNull();
    });
  });

  describe('getRefreshToken', () => {
    it('should retrieve refresh token after setTokens', () => {
      const tokens = {
        accessToken: 'my-access-token',
        refreshToken: 'my-refresh-token'
      };

      tokenStorage.setTokens(tokens);

      expect(tokenStorage.getRefreshToken()).toBe('my-refresh-token');
    });

    it('should return null when no token is stored', () => {
      expect(tokenStorage.getRefreshToken()).toBeNull();
    });

    it('should return null after clearTokens', () => {
      tokenStorage.setTokens({
        accessToken: 'test-token',
        refreshToken: 'refresh-token'
      });

      tokenStorage.clearTokens();

      expect(tokenStorage.getRefreshToken()).toBeNull();
    });
  });

  describe('clearTokens', () => {
    it('should remove both tokens from localStorage', () => {
      tokenStorage.setTokens({
        accessToken: 'access-token',
        refreshToken: 'refresh-token'
      });

      tokenStorage.clearTokens();

      expect(localStorage.getItem(storageKeys.accessToken)).toBeNull();
      expect(localStorage.getItem(storageKeys.refreshToken)).toBeNull();
    });

    it('should clear tokens even if only one exists', () => {
      localStorage.setItem(storageKeys.accessToken, 'some-token');

      tokenStorage.clearTokens();

      expect(localStorage.getItem(storageKeys.accessToken)).toBeNull();
      expect(localStorage.getItem(storageKeys.refreshToken)).toBeNull();
    });

    it('should not throw when localStorage is empty', () => {
      expect(() => {
        tokenStorage.clearTokens();
      }).not.toThrow();
    });
  });

  describe('integration scenarios', () => {
    it('should handle complete token lifecycle', () => {
      // Initially empty
      expect(tokenStorage.getAccessToken()).toBeNull();

      // Set tokens
      const tokens = {
        accessToken: 'lifecycle-access-token',
        refreshToken: 'lifecycle-refresh-token'
      };
      tokenStorage.setTokens(tokens);

      // Verify tokens are stored
      expect(tokenStorage.getAccessToken()).toBe('lifecycle-access-token');
      expect(tokenStorage.getRefreshToken()).toBe('lifecycle-refresh-token');

      // Update tokens
      const newTokens = {
        accessToken: 'new-lifecycle-access-token',
        refreshToken: 'new-lifecycle-refresh-token'
      };
      tokenStorage.setTokens(newTokens);

      expect(tokenStorage.getAccessToken()).toBe('new-lifecycle-access-token');
      expect(tokenStorage.getRefreshToken()).toBe('new-lifecycle-refresh-token');

      // Clear tokens
      tokenStorage.clearTokens();

      expect(tokenStorage.getAccessToken()).toBeNull();
      expect(tokenStorage.getRefreshToken()).toBeNull();
    });

    it('should maintain separate access and refresh tokens', () => {
      const accessToken = 'access-only-token';
      const refreshToken = 'refresh-only-token';

      tokenStorage.setTokens({
        accessToken,
        refreshToken
      });

      // Both should be independent
      expect(tokenStorage.getAccessToken()).toBe(accessToken);
      expect(tokenStorage.getRefreshToken()).toBe(refreshToken);
      expect(tokenStorage.getAccessToken()).not.toBe(tokenStorage.getRefreshToken());
    });
  });
});
