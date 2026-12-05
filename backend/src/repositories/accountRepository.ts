import type { AccountStatus, AccountType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';

export const accountRepository = {
  findByUserId(userId: string) {
    return prisma.account.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      include: {
        cards: {
          select: {
            id: true,
            cardNumberLast4: true,
            expiryMonth: true,
            expiryYear: true,
            status: true,
            createdAt: true,
          },
        },
      },
    });
  },

  findByIdAndUserId(id: string, userId: string) {
    return prisma.account.findFirst({
      where: { id, userId },
    });
  },

  findById(id: string) {
    return prisma.account.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            status: true,
          },
        },
      },
    });
  },

  findByAccountNumber(accountNumber: string) {
    return prisma.account.findUnique({
      where: { accountNumber },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            status: true,
          },
        },
      },
    });
  },

  async findManyAdmin(params: {
    page: number;
    limit: number;
    search?: string;
    status?: AccountStatus;
    accountType?: AccountType;
  }) {
    const where: Prisma.AccountWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.accountType ? { accountType: params.accountType } : {}),
      ...(params.search
        ? {
            OR: [
              { accountNumber: { contains: params.search, mode: 'insensitive' } },
              { user: { firstName: { contains: params.search, mode: 'insensitive' } } },
              { user: { lastName: { contains: params.search, mode: 'insensitive' } } },
              { user: { email: { contains: params.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.account.findMany({
        where,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              status: true,
            },
          },
          _count: {
            select: {
              cards: true,
              transactions: true,
            },
          },
        },
      }),
      prisma.account.count({ where }),
    ]);

    return { items, total };
  },

  updateStatus(id: string, status: AccountStatus) {
    return prisma.account.update({
      where: { id },
      data: { status },
    });
  },

  async getAggregateStats() {
    const [totalAccounts, balanceAgg] = await Promise.all([
      prisma.account.count(),
      prisma.account.aggregate({
        _sum: { currentBalance: true },
      }),
    ]);

    return {
      totalAccounts,
      totalBalanceCents: balanceAgg._sum.currentBalance ?? 0n,
    };
  },
};
