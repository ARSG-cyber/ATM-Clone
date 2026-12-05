import type { Prisma, UserRole, UserStatus } from '@prisma/client';
import { prisma } from '../config/prisma.js';

export const userRepository = {
  findById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phoneNumber: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  findByEmailWithAuth(email: string) {
    return prisma.user.findUnique({
      where: { email },
    });
  },

  findCustomerDetailById(id: string) {
    return prisma.user.findFirst({
      where: { id, role: 'CUSTOMER' },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phoneNumber: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        accounts: {
          orderBy: { createdAt: 'asc' },
          include: {
            cards: {
              select: {
                id: true,
                cardNumberLast4: true,
                expiryMonth: true,
                expiryYear: true,
                status: true,
                failedPinAttempts: true,
                lockedUntil: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });
  },

  async findManyCustomers(params: {
    page: number;
    limit: number;
    search?: string;
    status?: UserStatus;
  }) {
    const where: Prisma.UserWhereInput = {
      role: 'CUSTOMER',
      ...(params.status ? { status: params.status } : {}),
      ...(params.search
        ? {
            OR: [
              { firstName: { contains: params.search, mode: 'insensitive' } },
              { lastName: { contains: params.search, mode: 'insensitive' } },
              { email: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phoneNumber: true,
          role: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          accounts: {
            select: {
              id: true,
              accountNumber: true,
              accountType: true,
              currentBalance: true,
              currency: true,
              status: true,
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return { items, total };
  },

  create(data: {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string | null;
    passwordHash?: string | null;
    role?: UserRole;
    status?: UserStatus;
  }) {
    return prisma.user.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phoneNumber: data.phoneNumber ?? null,
        passwordHash: data.passwordHash ?? null,
        role: data.role ?? 'CUSTOMER',
        status: data.status ?? 'ACTIVE',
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
        updatedAt: true,
      },
    });
  },

  updateById(
    id: string,
    data: {
      firstName?: string;
      lastName?: string;
      email?: string;
      phoneNumber?: string | null;
      status?: UserStatus;
    },
  ) {
    return prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phoneNumber: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  countCustomers() {
    return prisma.user.count({ where: { role: 'CUSTOMER' } });
  },
};
