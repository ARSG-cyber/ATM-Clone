import type { AccountType } from '@prisma/client';
import { prisma } from '../config/prisma.js';

export const limitRepository = {
  findAll() {
    return prisma.transactionLimit.findMany({
      orderBy: { accountType: 'asc' },
    });
  },

  findByAccountType(accountType: AccountType) {
    return prisma.transactionLimit.findUnique({
      where: { accountType },
    });
  },

  updateByAccountType(
    accountType: AccountType,
    data: {
      maxWithdrawalPerTransaction: bigint;
      maxDailyWithdrawal: bigint;
      maxDailyTransfer: bigint;
      maxDepositPerTransaction: bigint;
    },
  ) {
    return prisma.transactionLimit.update({
      where: { accountType },
      data,
    });
  },
};
