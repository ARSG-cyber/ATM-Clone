import { api } from './api';
import type { ApiSuccessResponse, User } from '@/types';

export const customerService = {
  async getMe(): Promise<User> {
    const { data } = await api.get<ApiSuccessResponse<User>>('/customers/me');
    return data.data;
  },

  async updateMe(payload: {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string | null;
  }): Promise<User> {
    const { data } = await api.patch<ApiSuccessResponse<User>>('/customers/me', payload);
    return data.data;
  },
};
