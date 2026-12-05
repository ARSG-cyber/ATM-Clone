import axios, { AxiosError } from 'axios';
import { API_BASE_URL } from '@/constants';
import type { ApiErrorResponse } from '@/types';

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode: number, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

function getCookieValue(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

let inMemoryCsrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = getCookieValue('atm_csrf') || inMemoryCsrfToken;
    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    if (error.response?.data && !error.response.data.success && error.response.data.error) {
      const apiErr = error.response.data.error;
      return Promise.reject(
        new ApiClientError(apiErr.message, error.response.status, apiErr.code, apiErr.details),
      );
    }

    if (error.code === 'ECONNABORTED') {
      return Promise.reject(
        new ApiClientError('Request timed out. Please try again.', 408, 'TIMEOUT'),
      );
    }

    return Promise.reject(
      new ApiClientError(
        error.message || 'Unable to communicate with ATM server',
        error.response?.status ?? 503,
        'NETWORK_ERROR',
      ),
    );
  },
);

export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}
