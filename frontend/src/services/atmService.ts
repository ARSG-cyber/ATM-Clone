import { api } from './api';
import type {
  ApiSuccessResponse,
  PaginationMeta,
  TransactionRecord,
  TransactionStatus,
  TransactionType,
} from '@/types';

export interface AtmOperationResult {
  transaction: TransactionRecord;
  updatedBalanceCents: number;
  idempotentReplay: boolean;
}

export interface TransactionQueryParams {
  page?: number;
  limit?: number;
  type?: TransactionType;
  status?: TransactionStatus;
  startDate?: string;
  endDate?: string;
  sortBy?: 'createdAt' | 'amount';
  sortOrder?: 'asc' | 'desc';
  search?: string;
}

export const atmService = {
  async withdraw(payload: {
    accountId?: string;
    amountCents: number;
    terminalCode?: string;
    idempotencyKey: string;
    description?: string;
  }): Promise<AtmOperationResult> {
    const { data } = await api.post<ApiSuccessResponse<AtmOperationResult>>(
      '/atm/withdraw',
      payload,
    );
    return data.data;
  },

  async deposit(payload: {
    accountId?: string;
    amountCents: number;
    terminalCode?: string;
    idempotencyKey: string;
    description?: string;
  }): Promise<AtmOperationResult> {
    const { data } = await api.post<ApiSuccessResponse<AtmOperationResult>>(
      '/atm/deposit',
      payload,
    );
    return data.data;
  },

  async transfer(payload: {
    senderAccountId?: string;
    receiverAccountNumber: string;
    amountCents: number;
    idempotencyKey: string;
    description?: string;
  }): Promise<AtmOperationResult> {
    const { data } = await api.post<ApiSuccessResponse<AtmOperationResult>>(
      '/atm/transfer',
      payload,
    );
    return data.data;
  },

  async listTransactions(
    params: TransactionQueryParams = {},
  ): Promise<{ items: TransactionRecord[]; meta: PaginationMeta }> {
    const { data } = await api.get<ApiSuccessResponse<TransactionRecord[]>>(
      '/atm/transactions',
      { params },
    );
    return {
      items: data.data,
      meta: data.meta ?? { page: 1, limit: 10, total: data.data.length, totalPages: 1 },
    };
  },

  async getTransactionById(id: string): Promise<TransactionRecord> {
    const { data } = await api.get<ApiSuccessResponse<TransactionRecord>>(
      `/atm/transactions/${id}`,
    );
    return data.data;
  },
};
