import type { Prisma, TransactionStatus, TransactionType } from '@prisma/client';
import { prisma } from '../config/prisma.js';

export const transactionRepository = {
  findByIdempotencyKey(idempotencyKey: string) {
    return prisma.transaction.findUnique({
      where: { idempotencyKey },
      include: {
        account: {
          select: {
            id: true,
            accountNumber: true,
            accountType: true,
            currency: true,
            currentBalance: true,
          },
        },
        transfer: {
          include: {
            senderAccount: { select: { id: true, accountNumber: true } },
            receiverAccount: { select: { id: true, accountNumber: true } },
          },
        },
        ledgerEntries: true,
      },
    });
  },

  findByIdForUser(id: string, userId: string) {
    return prisma.transaction.findFirst({
      where: {
        id,
        OR: [
          { account: { userId } },
          { transfer: { senderAccount: { userId } } },
          { transfer: { receiverAccount: { userId } } },
        ],
      },
      include: {
        account: {
          select: {
            id: true,
            accountNumber: true,
            accountType: true,
            currency: true,
          },
        },
        terminal: {
          select: {
            id: true,
            terminalCode: true,
            name: true,
            location: true,
          },
        },
        transfer: {
          include: {
            senderAccount: {
              select: {
                id: true,
                accountNumber: true,
                user: { select: { firstName: true, lastName: true } },
              },
            },
            receiverAccount: {
              select: {
                id: true,
                accountNumber: true,
                user: { select: { firstName: true, lastName: true } },
              },
            },
          },
        },
        ledgerEntries: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            accountId: true,
            entryType: true,
            amount: true,
            createdAt: true,
          },
        },
      },
    });
  },

  async findManyForUser(params: {
    userId: string;
    page: number;
    limit: number;
    type?: TransactionType;
    status?: TransactionStatus;
    startDate?: Date;
    endDate?: Date;
    sortBy: 'createdAt' | 'amount';
    sortOrder: 'asc' | 'desc';
    search?: string;
  }) {
    const dateFilter: Prisma.DateTimeFilter = {};
    if (params.startDate) dateFilter.gte = params.startDate;
    if (params.endDate) dateFilter.lte = params.endDate;

    const where: Prisma.TransactionWhereInput = {
      OR: [
        { account: { userId: params.userId } },
        { transfer: { receiverAccount: { userId: params.userId } } },
      ],
      ...(params.type ? { transactionType: params.type } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.startDate || params.endDate ? { createdAt: dateFilter } : {}),
      ...(params.search
        ? {
            AND: [
              {
                OR: [
                  { referenceNumber: { contains: params.search, mode: 'insensitive' } },
                  { description: { contains: params.search, mode: 'insensitive' } },
                ],
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: { [params.sortBy]: params.sortOrder },
        include: {
          account: {
            select: {
              id: true,
              userId: true,
              accountNumber: true,
              accountType: true,
            },
          },
          transfer: {
            include: {
              senderAccount: { select: { id: true, userId: true, accountNumber: true } },
              receiverAccount: { select: { id: true, userId: true, accountNumber: true } },
            },
          },
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    return { items, total };
  },

  async findManyAdmin(params: {
    page: number;
    limit: number;
    type?: TransactionType;
    status?: TransactionStatus;
    startDate?: Date;
    endDate?: Date;
    sortBy: 'createdAt' | 'amount';
    sortOrder: 'asc' | 'desc';
    search?: string;
    customerId?: string;
    accountId?: string;
  }) {
    const dateFilter: Prisma.DateTimeFilter = {};
    if (params.startDate) dateFilter.gte = params.startDate;
    if (params.endDate) dateFilter.lte = params.endDate;

    const where: Prisma.TransactionWhereInput = {
      ...(params.type ? { transactionType: params.type } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.customerId ? { account: { userId: params.customerId } } : {}),
      ...(params.accountId ? { accountId: params.accountId } : {}),
      ...(params.startDate || params.endDate ? { createdAt: dateFilter } : {}),
      ...(params.search
        ? {
            OR: [
              { referenceNumber: { contains: params.search, mode: 'insensitive' } },
              { description: { contains: params.search, mode: 'insensitive' } },
              { account: { accountNumber: { contains: params.search, mode: 'insensitive' } } },
              {
                account: {
                  user: {
                    OR: [
                      { firstName: { contains: params.search, mode: 'insensitive' } },
                      { lastName: { contains: params.search, mode: 'insensitive' } },
                    ],
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: { [params.sortBy]: params.sortOrder },
        include: {
          account: {
            select: {
              id: true,
              accountNumber: true,
              accountType: true,
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          transfer: {
            include: {
              senderAccount: { select: { id: true, accountNumber: true } },
              receiverAccount: { select: { id: true, accountNumber: true } },
            },
          },
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    return { items, total };
  },

  async getDailyTotalByAccountAndType(accountId: string, transactionType: TransactionType) {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    const agg = await prisma.transaction.aggregate({
      where: {
        accountId,
        transactionType,
        status: 'COMPLETED',
        createdAt: { gte: startOfDay },
      },
      _sum: { amount: true },
    });

    return agg._sum.amount ?? 0n;
  },
};
