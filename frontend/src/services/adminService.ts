import { api } from './api';
import type {
  AccountStatus,
  AccountType,
  AdminAccountItem,
  AdminCustomerItem,
  AdminDashboardData,
  ApiSuccessResponse,
  AtmCard,
  AuditLogRecord,
  CardStatus,
  PaginationMeta,
  SystemSettingsData,
  TransactionRecord,
  TransactionStatus,
  TransactionType,
  User,
  UserStatus,
} from '@/types';

export const adminService = {
  async getDashboard(): Promise<AdminDashboardData> {
    const { data } = await api.get<ApiSuccessResponse<AdminDashboardData>>('/admin/dashboard');
    return data.data;
  },

  async listCustomers(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: UserStatus;
  }): Promise<{ items: AdminCustomerItem[]; meta: PaginationMeta }> {
    const { data } = await api.get<ApiSuccessResponse<AdminCustomerItem[]>>('/admin/customers', {
      params,
    });
    return {
      items: data.data,
      meta: data.meta ?? { page: 1, limit: 10, total: data.data.length, totalPages: 1 },
    };
  },

  async getCustomerDetails(id: string): Promise<AdminCustomerItem & { accounts: Array<{ id: string; accountNumber: string; accountType: AccountType; currency: string; currentBalanceCents: number; status: AccountStatus; createdAt: string; cards: AtmCard[] }> }> {
    const { data } = await api.get(`/admin/customers/${id}`);
    return data.data;
  },

  async createCustomer(payload: {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    initialAccountType: AccountType;
    initialDepositCents: number;
  }): Promise<{ customer: User; account: { id: string; accountNumber: string } }> {
    const { data } = await api.post('/admin/customers', payload);
    return data.data;
  },

  async updateCustomer(
    id: string,
    payload: {
      firstName?: string;
      lastName?: string;
      email?: string;
      phoneNumber?: string | null;
      status?: UserStatus;
    },
  ): Promise<User> {
    const { data } = await api.patch<ApiSuccessResponse<User>>(`/admin/customers/${id}`, payload);
    return data.data;
  },

  async listAccounts(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: AccountStatus;
    accountType?: AccountType;
  }): Promise<{ items: AdminAccountItem[]; meta: PaginationMeta }> {
    const { data } = await api.get<ApiSuccessResponse<AdminAccountItem[]>>('/admin/accounts', {
      params,
    });
    return {
      items: data.data,
      meta: data.meta ?? { page: 1, limit: 10, total: data.data.length, totalPages: 1 },
    };
  },

  async createAccount(payload: {
    userId: string;
    accountType: AccountType;
    initialBalanceCents: number;
  }): Promise<void> {
    await api.post('/admin/accounts', payload);
  },

  async updateAccountStatus(id: string, status: AccountStatus): Promise<void> {
    await api.patch(`/admin/accounts/${id}/status`, { status });
  },

  async listCards(params: {
    page?: number;
    limit?: number;
    status?: CardStatus;
    search?: string;
  }): Promise<{ items: AtmCard[]; meta: PaginationMeta }> {
    const { data } = await api.get<ApiSuccessResponse<AtmCard[]>>('/admin/cards', { params });
    return {
      items: data.data,
      meta: data.meta ?? { page: 1, limit: 10, total: data.data.length, totalPages: 1 },
    };
  },

  async issueCard(payload: {
    accountId: string;
    pin: string;
    expiryYears?: number;
  }): Promise<AtmCard & { issuedCardNumber: string }> {
    const { data } = await api.post('/admin/cards', payload);
    return data.data;
  },

  async updateCardStatus(id: string, status: CardStatus): Promise<AtmCard> {
    const { data } = await api.patch<ApiSuccessResponse<AtmCard>>(`/admin/cards/${id}/status`, {
      status,
    });
    return data.data;
  },

  async listTransactions(params: {
    page?: number;
    limit?: number;
    type?: TransactionType;
    status?: TransactionStatus;
    search?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<{ items: TransactionRecord[]; meta: PaginationMeta }> {
    const { data } = await api.get<ApiSuccessResponse<TransactionRecord[]>>(
      '/admin/transactions',
      { params },
    );
    return {
      items: data.data,
      meta: data.meta ?? { page: 1, limit: 10, total: data.data.length, totalPages: 1 },
    };
  },

  async listAuditLogs(params: {
    page?: number;
    limit?: number;
    action?: string;
    entityType?: string;
  }): Promise<{ items: AuditLogRecord[]; meta: PaginationMeta }> {
    const { data } = await api.get<ApiSuccessResponse<AuditLogRecord[]>>('/admin/audit-logs', {
      params,
    });
    return {
      items: data.data,
      meta: data.meta ?? { page: 1, limit: 20, total: data.data.length, totalPages: 1 },
    };
  },

  async getSettings(): Promise<SystemSettingsData> {
    const { data } = await api.get<ApiSuccessResponse<SystemSettingsData>>('/admin/settings');
    return data.data;
  },

  async updateLimit(
    accountType: AccountType,
    payload: {
      maxWithdrawalPerTransaction: number;
      maxDailyWithdrawal: number;
      maxDailyTransfer: number;
      maxDepositPerTransaction: number;
    },
  ): Promise<void> {
    await api.patch(`/admin/settings/limits/${accountType}`, payload);
  },
};
