import { api, setCsrfToken } from './api';
import type { Account, ApiSuccessResponse, AtmCard, User } from '@/types';

export interface CustomerLoginResponse {
  user: User;
  accounts: Account[];
  activeCard: AtmCard;
  csrfToken: string;
}

export interface AdminLoginResponse {
  user: User;
  csrfToken: string;
}

export interface MeResponse {
  user: User;
  accounts: Account[];
  csrfToken: string;
}

export const authService = {
  async loginCustomer(payload: { cardNumber: string; pin: string }): Promise<CustomerLoginResponse> {
    const { data } = await api.post<ApiSuccessResponse<CustomerLoginResponse>>(
      '/auth/login',
      payload,
    );
    setCsrfToken(data.data.csrfToken);
    return data.data;
  },

  async loginAdmin(payload: { email: string; password: string }): Promise<AdminLoginResponse> {
    const { data } = await api.post<ApiSuccessResponse<AdminLoginResponse>>(
      '/admin/auth/login',
      payload,
    );
    setCsrfToken(data.data.csrfToken);
    return data.data;
  },

  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } finally {
      setCsrfToken(null);
    }
  },

  async getMe(): Promise<MeResponse> {
    const { data } = await api.get<ApiSuccessResponse<MeResponse>>('/auth/me');
    setCsrfToken(data.data.csrfToken);
    return data.data;
  },

  async changePin(payload: { currentPin: string; newPin: string }): Promise<void> {
    await api.post('/auth/change-pin', payload);
  },
};
