import type { CardStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';

export const cardRepository = {
  findByCardNumberHash(cardNumberHash: string) {
    return prisma.atmCard.findUnique({
      where: { cardNumberHash },
      include: {
        account: {
          include: {
            user: true,
          },
        },
      },
    });
  },

  findByUserId(userId: string) {
    return prisma.atmCard.findMany({
      where: {
        account: {
          userId,
        },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        accountId: true,
        cardNumberLast4: true,
        expiryMonth: true,
        expiryYear: true,
        status: true,
        failedPinAttempts: true,
        lockedUntil: true,
        createdAt: true,
        updatedAt: true,
        account: {
          select: {
            id: true,
            accountNumber: true,
            accountType: true,
            currency: true,
            currentBalance: true,
            status: true,
          },
        },
      },
    });
  },

  findPrimaryActiveByUserId(userId: string) {
    return prisma.atmCard.findFirst({
      where: {
        account: { userId },
        status: 'ACTIVE',
      },
      orderBy: { createdAt: 'asc' },
    });
  },

  findById(id: string) {
    return prisma.atmCard.findUnique({
      where: { id },
      include: {
        account: {
          include: {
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
      },
    });
  },

  async findManyAdmin(params: {
    page: number;
    limit: number;
    status?: CardStatus;
    search?: string;
  }) {
    const where: Prisma.AtmCardWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.search
        ? {
            OR: [
              { cardNumberLast4: { contains: params.search } },
              { account: { accountNumber: { contains: params.search, mode: 'insensitive' } } },
              { account: { user: { firstName: { contains: params.search, mode: 'insensitive' } } } },
              { account: { user: { lastName: { contains: params.search, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.atmCard.findMany({
        where,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          accountId: true,
          cardNumberLast4: true,
          expiryMonth: true,
          expiryYear: true,
          status: true,
          failedPinAttempts: true,
          lockedUntil: true,
          createdAt: true,
          updatedAt: true,
          account: {
            select: {
              id: true,
              accountNumber: true,
              accountType: true,
              status: true,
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
        },
      }),
      prisma.atmCard.count({ where }),
    ]);

    return { items, total };
  },

  create(data: {
    accountId: string;
    cardNumberHash: string;
    cardNumberLast4: string;
    pinHash: string;
    expiryMonth: number;
    expiryYear: number;
  }) {
    return prisma.atmCard.create({
      data,
      select: {
        id: true,
        accountId: true,
        cardNumberLast4: true,
        expiryMonth: true,
        expiryYear: true,
        status: true,
        createdAt: true,
      },
    });
  },

  recordFailedAttempt(id: string, failedPinAttempts: number, lockedUntil: Date | null) {
    return prisma.atmCard.update({
      where: { id },
      data: {
        failedPinAttempts,
        lockedUntil,
      },
    });
  },

  resetFailedAttempts(id: string) {
    return prisma.atmCard.update({
      where: { id },
      data: {
        failedPinAttempts: 0,
        lockedUntil: null,
      },
    });
  },

  updatePinHash(id: string, pinHash: string) {
    return prisma.atmCard.update({
      where: { id },
      data: { pinHash },
    });
  },

  updateStatus(id: string, status: CardStatus) {
    return prisma.atmCard.update({
      where: { id },
      data: {
        status,
        ...(status === 'ACTIVE' ? { failedPinAttempts: 0, lockedUntil: null } : {}),
      },
      select: {
        id: true,
        accountId: true,
        cardNumberLast4: true,
        expiryMonth: true,
        expiryYear: true,
        status: true,
        failedPinAttempts: true,
        lockedUntil: true,
        updatedAt: true,
      },
    });
  },
};
