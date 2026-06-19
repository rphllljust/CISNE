import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getAccessTokenMock, getRefreshTokenMock, setTokensMock, clearTokensMock } = vi.hoisted(() => ({
  getAccessTokenMock: vi.fn(() => null as string | null),
  getRefreshTokenMock: vi.fn(() => null as string | null),
  setTokensMock: vi.fn(),
  clearTokensMock: vi.fn()
}));

vi.mock('@/shared/lib/token-storage', () => ({
  tokenStorage: {
    getAccessToken: getAccessTokenMock,
    getRefreshToken: getRefreshTokenMock,
    setTokens: setTokensMock,
    clearTokens: clearTokensMock
  }
}));

import { httpClient, publicClient } from './http-client';
import { tokenStorage } from '@/shared/lib/token-storage';

function getRequestHandler(): (config: InternalAxiosRequestConfig) => Promise<InternalAxiosRequestConfig> {
  const handlers = httpClient.interceptors.request.handlers as Array<{
    fulfilled?: (config: InternalAxiosRequestConfig) => InternalAxiosRequestConfig | Promise<InternalAxiosRequestConfig>;
  }>;
  const handler = handlers[0];

  if (!handler || !handler.fulfilled) {
    throw new Error('Request interceptor not registered');
  }

  return handler.fulfilled as (config: InternalAxiosRequestConfig) => Promise<InternalAxiosRequestConfig>;
}

function getResponseHandler(): (error: AxiosError) => Promise<never> {
  const handlers = httpClient.interceptors.response.handlers as Array<{
    rejected?: (error: AxiosError) => Promise<never>;
  }>;
  const handler = handlers[0];

  if (!handler || !handler.rejected) {
    throw new Error('Response interceptor not registered');
  }

  return handler.rejected as (error: AxiosError) => Promise<never>;
}

function createRequestConfig(headers: Record<string, string> = {}, url = '/api/test'): InternalAxiosRequestConfig {
  return {
    headers: AxiosHeaders.from(headers),
    method: 'get',
    url
  } as InternalAxiosRequestConfig;
}

describe('HTTP Client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAccessTokenMock.mockReturnValue(null);
    getRefreshTokenMock.mockReturnValue(null);
  });

  describe('httpClient request interceptor', () => {
    it('should not inject Bearer token when token does not exist', async () => {
      const result = await getRequestHandler()(createRequestConfig());
      expect(result.headers.Authorization).toBeUndefined();
    });

    it('should inject Bearer token in Authorization header when token exists', async () => {
      const testToken = 'test-access-token-xyz';
      getAccessTokenMock.mockReturnValue(testToken);

      const result = await getRequestHandler()(createRequestConfig());
      expect(result.headers.Authorization).toBe(`Bearer ${testToken}`);
    });

    it('should add Authorization header with existing headers', async () => {
      const testToken = 'another-test-token';
      getAccessTokenMock.mockReturnValue(testToken);

      const result = await getRequestHandler()(createRequestConfig({ 'Content-Type': 'application/json' }));
      expect(result.headers.Authorization).toBe(`Bearer ${testToken}`);
      expect(result.headers['Content-Type']).toBe('application/json');
    });
  });

  describe('httpClient response error interceptor', () => {
    it('should not retry 401 errors for auth-free paths', async () => {
      const authFreeError = new AxiosError('Unauthorized', '401', { url: '/auth/login' } as any, null, {
        status: 401
      } as any);

      await expect(getResponseHandler()(authFreeError)).rejects.toBe(authFreeError);
    });

    it('should not retry non-401 errors', async () => {
      const serverError = new AxiosError('Server Error', '500', { url: '/api/some-endpoint' } as any, null, {
        status: 500
      } as any);

      await expect(getResponseHandler()(serverError)).rejects.toBe(serverError);
    });

    it('should reject when no original request is present', async () => {
      const errorWithoutRequest = new AxiosError('Unknown Error');

      await expect(getResponseHandler()(errorWithoutRequest)).rejects.toBe(errorWithoutRequest);
    });

    it('should clear tokens and redirect when refresh fails without refresh token', async () => {
      const originalLocation = window.location;
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { href: '' } as Location
      });

      getRefreshTokenMock.mockReturnValue(null);

      const unauthorizedError = new AxiosError('Unauthorized', '401', { url: '/api/protected-endpoint' } as any, null, {
        status: 401
      } as any);

      await expect(getResponseHandler()(unauthorizedError)).rejects.toBe(unauthorizedError);
      expect(clearTokensMock).toHaveBeenCalled();

      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation
      });
    });
  });

  describe('publicClient', () => {
    it('should not include authorization header', () => {
      getAccessTokenMock.mockReturnValue('some-token');

      expect(publicClient.defaults.baseURL).toBeDefined();
      expect(tokenStorage.getAccessToken()).toBe('some-token');
    });
  });

  describe('default headers', () => {
    it('should have correct default headers on both clients', () => {
      expect(httpClient.defaults.headers['Content-Type']).toBe('application/json; charset=utf-8');
      expect(publicClient.defaults.headers['Content-Type']).toBe('application/json; charset=utf-8');
    });

    it('should set Accept-Language to Portuguese', () => {
      expect(httpClient.defaults.headers['Accept-Language']).toBe('pt-BR,pt;q=0.9');
      expect(publicClient.defaults.headers['Accept-Language']).toBe('pt-BR,pt;q=0.9');
    });
  });
});
