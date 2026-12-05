import { api } from './api';
import type { Account, ApiSuccessResponse, AtmCard, BalanceSummary } from '@/types';

export const accountService = {
  async getMyAccounts(): Promise<Account[]> {
    const { data } = await api.get<ApiSuccessResponse<Account[]>>('/accounts/me');
    return data.data;
  },

  async getMyBalance(accountId?: string): Promise<BalanceSummary> {
    const { data } = await api.get<ApiSuccessResponse<BalanceSummary>>('/accounts/me/balance', {
      params: accountId ? { accountId } : undefined,
    });
    return data.data;
  },

  async getMyCards(): Promise<AtmCard[]> {
    const { data } = await api.get<ApiSuccessResponse<AtmCard[]>>('/accounts/me/cards');
    return data.data;
  },
};
