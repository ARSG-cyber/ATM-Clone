import crypto from 'node:crypto';
import type {
  AccountStatus,
  AccountType,
  CardStatus,
  Prisma,
  TransactionStatus,
  TransactionType,
  UserStatus,
} from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { ConflictError, NotFoundError, ValidationError } from '../errors/AppError.js';
import { accountRepository } from '../repositories/accountRepository.js';
import { auditLogRepository } from '../repositories/auditLogRepository.js';
import { cardRepository } from '../repositories/cardRepository.js';
import { limitRepository } from '../repositories/limitRepository.js';
import { sessionRepository } from '../repositories/sessionRepository.js';
import { terminalRepository } from '../repositories/terminalRepository.js';
import { transactionRepository } from '../repositories/transactionRepository.js';
import { userRepository } from '../repositories/userRepository.js';
import type { RequestMetadata } from '../types/index.js';
import {
  generateTransactionReference,
  hashCardNumber,
  hashSecret,
  maskCardLast4,
} from '../utils/crypto.js';
import { serializeBigInt } from '../utils/money.js';

function generateAccountNumber(): string {
  const digits = crypto.randomInt(1000000000, 9999999999);
  return `4010${digits}`;
}

function generateCardNumber16(): string {
  // Simulated 16-digit card number starting with fictional BIN 453289
  const middle = crypto.randomInt(100000000, 999999999).toString();
  const suffix = crypto.randomInt(1, 9).toString();
  return `453289${middle}${suffix}`;
}

export const adminService = {
  async getDashboardStats() {
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);
    sevenDaysAgo.setUTCHours(0, 0, 0, 0);

    const [
      totalCustomers,
      accountStats,
      totalTransactions,
      dailyDepositsAgg,
      dailyWithdrawalsAgg,
      recentTransactions,
      recentAuditLogs,
      weeklyTransactions,
    ] = await Promise.all([
      userRepository.countCustomers(),
      accountRepository.getAggregateStats(),
      prisma.transaction.count(),
      prisma.transaction.aggregate({
        where: {
          transactionType: 'DEPOSIT',
          status: 'COMPLETED',
          createdAt: { gte: startOfToday },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          transactionType: 'WITHDRAWAL',
          status: 'COMPLETED',
          createdAt: { gte: startOfToday },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: {
          account: {
            select: {
              accountNumber: true,
              user: { select: { firstName: true, lastName: true } },
            },
          },
        },
      }),
      prisma.auditLog.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { firstName: true, lastName: true, email: true, role: true } },
        },
      }),
      prisma.transaction.findMany({
        where: {
          status: 'COMPLETED',
          createdAt: { gte: sevenDaysAgo },
        },
        select: {
          transactionType: true,
          amount: true,
          createdAt: true,
        },
      }),
    ]);

    const volumeByDay = new Map<
      string,
      { date: string; depositsCents: number; withdrawalsCents: number; transfersCents: number }
    >();
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(sevenDaysAgo);
      d.setUTCDate(sevenDaysAgo.getUTCDate() + i);
      const key = d.toISOString().slice(0, 10);
      volumeByDay.set(key, {
        date: key,
        depositsCents: 0,
        withdrawalsCents: 0,
        transfersCents: 0,
      });
    }

    for (const tx of weeklyTransactions) {
      const key = tx.createdAt.toISOString().slice(0, 10);
      const bucket = volumeByDay.get(key);
      if (!bucket) continue;
      const amt = Number(tx.amount);
      if (tx.transactionType === 'DEPOSIT') bucket.depositsCents += amt;
      else if (tx.transactionType === 'WITHDRAWAL') bucket.withdrawalsCents += amt;
      else if (tx.transactionType === 'TRANSFER') bucket.transfersCents += amt;
    }

    return {
      metrics: {
        totalCustomers,
        totalAccounts: accountStats.totalAccounts,
        totalBalanceCents: serializeBigInt(accountStats.totalBalanceCents),
        totalTransactions,
        dailyDepositsCents: serializeBigInt(dailyDepositsAgg._sum.amount ?? 0n),
        dailyWithdrawalsCents: serializeBigInt(dailyWithdrawalsAgg._sum.amount ?? 0n),
      },
      volumeChart: Array.from(volumeByDay.values()),
      recentTransactions: recentTransactions.map((tx) => ({
        id: tx.id,
        referenceNumber: tx.referenceNumber,
        transactionType: tx.transactionType,
        amountCents: serializeBigInt(tx.amount),
        currency: tx.currency,
        status: tx.status,
        accountNumber: tx.account.accountNumber,
        customerName: `${tx.account.user.firstName} ${tx.account.user.lastName}`,
        createdAt: tx.createdAt,
      })),
      recentActivity: recentAuditLogs,
    };
  },

  async listCustomers(query: {
    page: number;
    limit: number;
    search?: string;
    status?: UserStatus;
  }) {
    const { items, total } = await userRepository.findManyCustomers(query);
    return {
      items: items.map((c) => ({
        ...c,
        accounts: c.accounts.map((a) => ({
          ...a,
          currentBalanceCents: serializeBigInt(a.currentBalance),
          currentBalance: undefined,
        })),
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getCustomerDetails(id: string) {
    const customer = await userRepository.findCustomerDetailById(id);
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    return {
      ...customer,
      accounts: customer.accounts.map((acc) => ({
        id: acc.id,
        accountNumber: acc.accountNumber,
        accountType: acc.accountType,
        currency: acc.currency,
        currentBalanceCents: serializeBigInt(acc.currentBalance),
        status: acc.status,
        createdAt: acc.createdAt,
        cards: acc.cards.map((card) => ({
          ...card,
          maskedNumber: maskCardLast4(card.cardNumberLast4),
        })),
      })),
    };
  },

  async createCustomer(
    adminId: string,
    input: {
      firstName: string;
      lastName: string;
      email: string;
      phoneNumber?: string;
      initialAccountType: AccountType;
      initialDepositCents: number;
    },
    metadata: RequestMetadata,
  ) {
    const existing = await userRepository.findByEmailWithAuth(input.email);
    if (existing) {
      throw new ConflictError('A user with this email already exists');
    }

    const initialCents = BigInt(input.initialDepositCents);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          phoneNumber: input.phoneNumber ?? null,
          role: 'CUSTOMER',
          status: 'ACTIVE',
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phoneNumber: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });

      const account = await tx.account.create({
        data: {
          userId: user.id,
          accountNumber: generateAccountNumber(),
          accountType: input.initialAccountType,
          currency: 'USD',
          currentBalance: initialCents,
          status: 'ACTIVE',
        },
      });

      if (initialCents > 0n) {
        const openingTx = await tx.transaction.create({
          data: {
            referenceNumber: generateTransactionReference('OPN'),
            accountId: account.id,
            transactionType: 'DEPOSIT',
            amount: initialCents,
            currency: 'USD',
            status: 'COMPLETED',
            description: 'Initial account opening deposit',
          },
        });

        await tx.ledgerEntry.create({
          data: {
            transactionId: openingTx.id,
            accountId: account.id,
            entryType: 'CREDIT',
            amount: initialCents,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'ADMIN_CUSTOMER_CREATED',
          entityType: 'USER',
          entityId: user.id,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
          metadata: {
            customerEmail: user.email,
            accountId: account.id,
            initialDepositCents: Number(initialCents),
          } satisfies Prisma.InputJsonValue,
        },
      });

      return { user, account };
    });

    return {
      customer: result.user,
      account: {
        id: result.account.id,
        accountNumber: result.account.accountNumber,
        accountType: result.account.accountType,
        currency: result.account.currency,
        currentBalanceCents: serializeBigInt(result.account.currentBalance),
        status: result.account.status,
      },
    };
  },

  async updateCustomer(
    adminId: string,
    customerId: string,
    data: {
      firstName?: string;
      lastName?: string;
      email?: string;
      phoneNumber?: string | null;
      status?: UserStatus;
    },
    metadata: RequestMetadata,
  ) {
    const existing = await userRepository.findCustomerDetailById(customerId);
    if (!existing) {
      throw new NotFoundError('Customer not found');
    }

    const updated = await userRepository.updateById(customerId, data);

    if (data.status && data.status !== 'ACTIVE') {
      await sessionRepository.revokeAllForUser(customerId);
    }

    await auditLogRepository.create({
      userId: adminId,
      action: 'ADMIN_CUSTOMER_UPDATED',
      entityType: 'USER',
      entityId: customerId,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
      metadata: {
        changes: data,
      } satisfies Prisma.InputJsonValue,
    });

    return updated;
  },

  async listAccounts(query: {
    page: number;
    limit: number;
    search?: string;
    status?: AccountStatus;
    accountType?: AccountType;
  }) {
    const { items, total } = await accountRepository.findManyAdmin(query);
    return {
      items: items.map((acc) => ({
        id: acc.id,
        accountNumber: acc.accountNumber,
        accountType: acc.accountType,
        currency: acc.currency,
        currentBalanceCents: serializeBigInt(acc.currentBalance),
        status: acc.status,
        createdAt: acc.createdAt,
        updatedAt: acc.updatedAt,
        user: acc.user,
        cardsCount: acc._count.cards,
        transactionsCount: acc._count.transactions,
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async createAccount(
    adminId: string,
    input: {
      userId: string;
      accountType: AccountType;
      initialBalanceCents: number;
    },
    metadata: RequestMetadata,
  ) {
    const customer = await userRepository.findCustomerDetailById(input.userId);
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    const initialCents = BigInt(input.initialBalanceCents);

    const account = await prisma.$transaction(async (tx) => {
      const created = await tx.account.create({
        data: {
          userId: input.userId,
          accountNumber: generateAccountNumber(),
          accountType: input.accountType,
          currency: 'USD',
          currentBalance: initialCents,
          status: 'ACTIVE',
        },
      });

      if (initialCents > 0n) {
        const openingTx = await tx.transaction.create({
          data: {
            referenceNumber: generateTransactionReference('OPN'),
            accountId: created.id,
            transactionType: 'DEPOSIT',
            amount: initialCents,
            currency: 'USD',
            status: 'COMPLETED',
            description: 'Initial account opening deposit',
          },
        });

        await tx.ledgerEntry.create({
          data: {
            transactionId: openingTx.id,
            accountId: created.id,
            entryType: 'CREDIT',
            amount: initialCents,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: adminId,
          action: 'ADMIN_ACCOUNT_CREATED',
          entityType: 'ACCOUNT',
          entityId: created.id,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
          metadata: {
            customerId: input.userId,
            accountType: input.accountType,
            initialBalanceCents: Number(initialCents),
          } satisfies Prisma.InputJsonValue,
        },
      });

      return created;
    });

    return {
      id: account.id,
      userId: account.userId,
      accountNumber: account.accountNumber,
      accountType: account.accountType,
      currency: account.currency,
      currentBalanceCents: serializeBigInt(account.currentBalance),
      status: account.status,
      createdAt: account.createdAt,
    };
  },

  async updateAccountStatus(
    adminId: string,
    accountId: string,
    status: AccountStatus,
    metadata: RequestMetadata,
  ) {
    const existing = await accountRepository.findById(accountId);
    if (!existing) {
      throw new NotFoundError('Account not found');
    }

    const updated = await accountRepository.updateStatus(accountId, status);

    await auditLogRepository.create({
      userId: adminId,
      action: 'ADMIN_ACCOUNT_STATUS_UPDATED',
      entityType: 'ACCOUNT',
      entityId: accountId,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
      metadata: {
        previousStatus: existing.status,
        newStatus: status,
      } satisfies Prisma.InputJsonValue,
    });

    return {
      id: updated.id,
      accountNumber: updated.accountNumber,
      accountType: updated.accountType,
      currency: updated.currency,
      currentBalanceCents: serializeBigInt(updated.currentBalance),
      status: updated.status,
    };
  },

  async listCards(query: {
    page: number;
    limit: number;
    status?: CardStatus;
    search?: string;
  }) {
    const { items, total } = await cardRepository.findManyAdmin(query);
    return {
      items: items.map((card) => ({
        ...card,
        maskedNumber: maskCardLast4(card.cardNumberLast4),
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async issueCard(
    adminId: string,
    input: {
      accountId: string;
      pin: string;
      expiryYears: number;
    },
    metadata: RequestMetadata,
  ) {
    const account = await accountRepository.findById(input.accountId);
    if (!account) {
      throw new NotFoundError('Target account not found');
    }
    if (account.status !== 'ACTIVE') {
      throw new ValidationError('Cannot issue an ATM card for a frozen or closed account');
    }

    const cardNumber = generateCardNumber16();
    const cardNumberHash = hashCardNumber(cardNumber);
    const cardNumberLast4 = cardNumber.slice(-4);
    const pinHash = await hashSecret(input.pin);

    const now = new Date();
    const expiryMonth = now.getUTCMonth() + 1;
    const expiryYear = now.getUTCFullYear() + input.expiryYears;

    const card = await cardRepository.create({
      accountId: account.id,
      cardNumberHash,
      cardNumberLast4,
      pinHash,
      expiryMonth,
      expiryYear,
    });

    await auditLogRepository.create({
      userId: adminId,
      action: 'ADMIN_CARD_ISSUED',
      entityType: 'ATM_CARD',
      entityId: card.id,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
      metadata: {
        accountId: account.id,
        cardLast4: cardNumberLast4,
      } satisfies Prisma.InputJsonValue,
    });

    // Return the generated simulated card number ONCE upon issuance so the admin/developer can hand it to the test user
    return {
      ...card,
      issuedCardNumber: cardNumber,
      maskedNumber: maskCardLast4(cardNumberLast4),
    };
  },

  async updateCardStatus(
    adminId: string,
    cardId: string,
    status: CardStatus,
    metadata: RequestMetadata,
  ) {
    const existing = await cardRepository.findById(cardId);
    if (!existing) {
      throw new NotFoundError('ATM card not found');
    }

    const updated = await cardRepository.updateStatus(cardId, status);

    await auditLogRepository.create({
      userId: adminId,
      action: 'ADMIN_CARD_STATUS_UPDATED',
      entityType: 'ATM_CARD',
      entityId: cardId,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
      metadata: {
        previousStatus: existing.status,
        newStatus: status,
        cardLast4: existing.cardNumberLast4,
      } satisfies Prisma.InputJsonValue,
    });

    return {
      ...updated,
      maskedNumber: maskCardLast4(updated.cardNumberLast4),
    };
  },

  async listTransactions(query: {
    page: number;
    limit: number;
    type?: TransactionType;
    status?: TransactionStatus;
    startDate?: string;
    endDate?: string;
    sortBy: 'createdAt' | 'amount';
    sortOrder: 'asc' | 'desc';
    search?: string;
    customerId?: string;
    accountId?: string;
  }) {
    const { items, total } = await transactionRepository.findManyAdmin({
      ...query,
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
    });

    return {
      items: items.map((tx) => ({
        id: tx.id,
        referenceNumber: tx.referenceNumber,
        accountId: tx.accountId,
        transactionType: tx.transactionType,
        amountCents: serializeBigInt(tx.amount),
        currency: tx.currency,
        status: tx.status,
        description: tx.description,
        createdAt: tx.createdAt,
        account: {
          id: tx.account.id,
          accountNumber: tx.account.accountNumber,
          accountType: tx.account.accountType,
          customer: tx.account.user,
        },
        transfer: tx.transfer
          ? {
              senderAccountNumber: tx.transfer.senderAccount.accountNumber,
              receiverAccountNumber: tx.transfer.receiverAccount.accountNumber,
            }
          : null,
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async listAuditLogs(query: {
    page: number;
    limit: number;
    action?: string;
    entityType?: string;
    userId?: string;
  }) {
    const { items, total } = await auditLogRepository.findManyAdmin(query);
    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getSystemSettings() {
    const [limits, terminals] = await Promise.all([
      limitRepository.findAll(),
      terminalRepository.findAll(),
    ]);

    return {
      limits: limits.map((l) => ({
        id: l.id,
        accountType: l.accountType,
        maxWithdrawalPerTransactionCents: serializeBigInt(l.maxWithdrawalPerTransaction),
        maxDailyWithdrawalCents: serializeBigInt(l.maxDailyWithdrawal),
        maxDailyTransferCents: serializeBigInt(l.maxDailyTransfer),
        maxDepositPerTransactionCents: serializeBigInt(l.maxDepositPerTransaction),
        currency: l.currency,
      })),
      terminals,
    };
  },

  async updateLimit(
    adminId: string,
    accountType: AccountType,
    input: {
      maxWithdrawalPerTransaction: number;
      maxDailyWithdrawal: number;
      maxDailyTransfer: number;
      maxDepositPerTransaction: number;
    },
    metadata: RequestMetadata,
  ) {
    const updated = await limitRepository.updateByAccountType(accountType, {
      maxWithdrawalPerTransaction: BigInt(input.maxWithdrawalPerTransaction),
      maxDailyWithdrawal: BigInt(input.maxDailyWithdrawal),
      maxDailyTransfer: BigInt(input.maxDailyTransfer),
      maxDepositPerTransaction: BigInt(input.maxDepositPerTransaction),
    });

    await auditLogRepository.create({
      userId: adminId,
      action: 'ADMIN_TRANSACTION_LIMIT_UPDATED',
      entityType: 'TRANSACTION_LIMIT',
      entityId: updated.id,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
      metadata: {
        accountType,
        ...input,
      } satisfies Prisma.InputJsonValue,
    });

    return {
      id: updated.id,
      accountType: updated.accountType,
      maxWithdrawalPerTransactionCents: serializeBigInt(updated.maxWithdrawalPerTransaction),
      maxDailyWithdrawalCents: serializeBigInt(updated.maxDailyWithdrawal),
      maxDailyTransferCents: serializeBigInt(updated.maxDailyTransfer),
      maxDepositPerTransactionCents: serializeBigInt(updated.maxDepositPerTransaction),
      currency: updated.currency,
    };
  },
};
