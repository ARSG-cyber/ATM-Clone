export type UserRole = 'CUSTOMER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'DISABLED';
export type AccountType = 'SAVINGS' | 'CHECKING';
export type AccountStatus = 'ACTIVE' | 'FROZEN' | 'CLOSED';
export type CardStatus = 'ACTIVE' | 'BLOCKED' | 'EXPIRED';
export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'TRANSFER' | 'REVERSAL';
export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REVERSED';
export type TransactionDirection = 'CREDIT' | 'DEBIT';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface AccountLimit {
  maxWithdrawalPerTransactionCents: number;
  maxDailyWithdrawalCents: number;
  maxDailyTransferCents: number;
  maxDepositPerTransactionCents: number;
}

export interface AtmCard {
  id: string;
  accountId?: string;
  maskedNumber: string;
  cardNumberLast4: string;
  expiryMonth: number;
  expiryYear: number;
  status: CardStatus;
  failedPinAttempts?: number;
  lockedUntil?: string | null;
  createdAt?: string;
  account?: {
    id: string;
    accountNumber: string;
    accountType: AccountType;
    currency: string;
    currentBalanceCents: number;
    status: AccountStatus;
    user?: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  };
}

export interface Account {
  id: string;
  accountNumber: string;
  accountType: AccountType;
  currency: string;
  currentBalanceCents: number;
  status: AccountStatus;
  createdAt: string;
  updatedAt?: string;
  limits?: AccountLimit | null;
  cards?: AtmCard[];
}

export interface BalanceSummary {
  accountId: string;
  accountNumber: string;
  accountType: AccountType;
  currency: string;
  currentBalanceCents: number;
  availableBalanceCents: number;
  totalBalanceCents: number;
  status: AccountStatus;
}

export interface TransactionRecord {
  id: string;
  referenceNumber: string;
  accountId: string;
  transactionType: TransactionType;
  amountCents: number;
  currency: string;
  status: TransactionStatus;
  direction: TransactionDirection;
  description: string | null;
  createdAt: string;
  updatedAt?: string;
  account?: {
    id: string;
    accountNumber: string;
    accountType: AccountType;
    customer?: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  };
  terminal?: {
    id: string;
    terminalCode: string;
    name: string;
    location: string;
  } | null;
  transfer?: {
    id?: string;
    senderAccountId?: string;
    receiverAccountId?: string;
    senderAccountNumber?: string;
    receiverAccountNumber?: string;
    senderName?: string;
    receiverName?: string;
    amountCents?: number;
    description?: string | null;
  } | null;
  ledgerEntries?: Array<{
    id: string;
    accountId: string;
    entryType: 'DEBIT' | 'CREDIT';
    amountCents: number;
    createdAt: string;
  }>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface AdminDashboardData {
  metrics: {
    totalCustomers: number;
    totalAccounts: number;
    totalBalanceCents: number;
    totalTransactions: number;
    dailyDepositsCents: number;
    dailyWithdrawalsCents: number;
  };
  volumeChart: Array<{
    date: string;
    depositsCents: number;
    withdrawalsCents: number;
    transfersCents: number;
  }>;
  recentTransactions: Array<{
    id: string;
    referenceNumber: string;
    transactionType: TransactionType;
    amountCents: number;
    currency: string;
    status: TransactionStatus;
    accountNumber: string;
    customerName: string;
    createdAt: string;
  }>;
  recentActivity: AuditLogRecord[];
}

export interface AuditLogRecord {
  id: string;
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user?: {
    id?: string;
    firstName: string;
    lastName: string;
    email: string;
    role: UserRole;
  } | null;
}

export interface AdminCustomerItem extends User {
  accounts: Array<{
    id: string;
    accountNumber: string;
    accountType: AccountType;
    currentBalanceCents: number;
    currency: string;
    status: AccountStatus;
  }>;
}

export interface AdminAccountItem {
  id: string;
  accountNumber: string;
  accountType: AccountType;
  currency: string;
  currentBalanceCents: number;
  status: AccountStatus;
  createdAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    status: UserStatus;
  };
  cardsCount: number;
  transactionsCount: number;
}

export interface SystemSettingsData {
  limits: Array<
    AccountLimit & {
      id: string;
      accountType: AccountType;
      currency: string;
    }
  >;
  terminals: Array<{
    id: string;
    terminalCode: string;
    name: string;
    location: string;
    status: 'ACTIVE' | 'MAINTENANCE' | 'DISABLED';
  }>;
}
