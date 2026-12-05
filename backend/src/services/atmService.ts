import { Prisma, type AccountType, type TransactionStatus, type TransactionType } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import {
  ForbiddenError,
  NotFoundError,
  UnprocessableEntityError,
  ValidationError,
} from '../errors/AppError.js';
import { accountRepository } from '../repositories/accountRepository.js';
import { transactionRepository } from '../repositories/transactionRepository.js';
import type { RequestMetadata } from '../types/index.js';
import { generateTransactionReference } from '../utils/crypto.js';
import { parseAmountCents, serializeBigInt } from '../utils/money.js';

interface LockedAccountRow {
  id: string;
  user_id: string;
  account_number: string;
  account_type: AccountType;
  currency: string;
  current_balance: bigint;
  status: 'ACTIVE' | 'FROZEN' | 'CLOSED';
}

const DEFAULT_LIMITS = {
  maxWithdrawalPerTransaction: 100_000n, // $1,000.00
  maxDailyWithdrawal: 250_000n, // $2,500.00
  maxDailyTransfer: 500_000n, // $5,000.00
  maxDepositPerTransaction: 1_000_000n, // $10,000.00
};

function serializeTransactionRecord(
  tx: {
    id: string;
    referenceNumber: string;
    accountId: string;
    transactionType: TransactionType;
    amount: bigint;
    currency: string;
    status: TransactionStatus;
    description: string | null;
    createdAt: Date;
    updatedAt: Date;
    account?: {
      id: string;
      userId?: string;
      accountNumber: string;
      accountType: string;
    };
    transfer?: {
      senderAccountId: string;
      receiverAccountId: string;
      senderAccount?: { id: string; userId?: string; accountNumber: string };
      receiverAccount?: { id: string; userId?: string; accountNumber: string };
    } | null;
  },
  viewerUserId?: string,
) {
  let direction: 'CREDIT' | 'DEBIT' = 'CREDIT';
  if (tx.transactionType === 'WITHDRAWAL') {
    direction = 'DEBIT';
  } else if (tx.transactionType === 'DEPOSIT') {
    direction = 'CREDIT';
  } else if (tx.transactionType === 'TRANSFER') {
    if (viewerUserId && tx.transfer?.receiverAccount?.userId === viewerUserId && tx.account?.userId !== viewerUserId) {
      direction = 'CREDIT';
    } else {
      direction = 'DEBIT';
    }
  }

  return {
    id: tx.id,
    referenceNumber: tx.referenceNumber,
    accountId: tx.accountId,
    transactionType: tx.transactionType,
    amountCents: serializeBigInt(tx.amount),
    currency: tx.currency,
    status: tx.status,
    direction,
    description: tx.description,
    createdAt: tx.createdAt,
    updatedAt: tx.updatedAt,
    account: tx.account
      ? {
          id: tx.account.id,
          accountNumber: tx.account.accountNumber,
          accountType: tx.account.accountType,
        }
      : undefined,
    transfer: tx.transfer
      ? {
          senderAccountId: tx.transfer.senderAccountId,
          receiverAccountId: tx.transfer.receiverAccountId,
          senderAccountNumber: tx.transfer.senderAccount?.accountNumber,
          receiverAccountNumber: tx.transfer.receiverAccount?.accountNumber,
        }
      : null,
  };
}

async function resolveOwnedAccountId(userId: string, requestedAccountId?: string): Promise<string> {
  const accounts = await accountRepository.findByUserId(userId);
  if (accounts.length === 0) {
    throw new NotFoundError('No bank account found for authenticated customer');
  }

  if (requestedAccountId) {
    const owned = accounts.find((a) => a.id === requestedAccountId);
    if (!owned) {
      throw new ForbiddenError('You do not have access to the specified account');
    }
    return owned.id;
  }

  const primary = accounts.find((a) => a.status === 'ACTIVE') ?? accounts[0];
  return primary.id;
}

async function getDailyCompletedTotalTx(
  tx: Prisma.TransactionClient,
  accountId: string,
  transactionType: TransactionType,
): Promise<bigint> {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const agg = await tx.transaction.aggregate({
    where: {
      accountId,
      transactionType,
      status: 'COMPLETED',
      createdAt: { gte: startOfDay },
    },
    _sum: { amount: true },
  });

  return agg._sum.amount ?? 0n;
}

async function getLimitsTx(tx: Prisma.TransactionClient, accountType: AccountType) {
  const limit = await tx.transactionLimit.findUnique({ where: { accountType } });
  return limit ?? DEFAULT_LIMITS;
}

async function findIdempotentReplay(idempotencyKey: string, userId: string) {
  const existing = await transactionRepository.findByIdempotencyKey(idempotencyKey);
  if (!existing) return null;

  const account = await accountRepository.findById(existing.accountId);
  if (!account || account.userId !== userId) {
    throw new ForbiddenError('Idempotency key belongs to another account');
  }

  return {
    transaction: serializeTransactionRecord(existing, userId),
    updatedBalanceCents: serializeBigInt(account.currentBalance),
    idempotentReplay: true,
  };
}

export const atmService = {
  async withdraw(
    userId: string,
    input: {
      accountId?: string;
      amountCents: number;
      terminalCode?: string;
      idempotencyKey?: string;
      description?: string;
    },
    metadata: RequestMetadata,
  ) {
    const amount = parseAmountCents(input.amountCents);
    if (input.idempotencyKey) {
      const replay = await findIdempotentReplay(input.idempotencyKey, userId);
      if (replay) return replay;
    }

    const accountId = await resolveOwnedAccountId(userId, input.accountId);

    try {
      return await prisma.$transaction(async (tx) => {
        const rows = await tx.$queryRaw<LockedAccountRow[]>`
          SELECT id, user_id, account_number, account_type, currency, current_balance, status
          FROM accounts
          WHERE id = ${accountId}::uuid
          FOR UPDATE
        `;

        const lockedAccount = rows[0];
        if (!lockedAccount || lockedAccount.user_id !== userId) {
          throw new ForbiddenError('Unauthorized account access');
        }

        if (lockedAccount.status !== 'ACTIVE') {
          throw new UnprocessableEntityError(
            `Account is ${lockedAccount.status.toLowerCase()} and cannot process withdrawals`,
            'ACCOUNT_NOT_ACTIVE',
          );
        }

        const activeCard = await tx.atmCard.findFirst({
          where: { accountId: lockedAccount.id, status: 'ACTIVE' },
        });
        if (!activeCard) {
          throw new ForbiddenError('No active ATM card linked to this account', 'NO_ACTIVE_CARD');
        }

        const limits = await getLimitsTx(tx, lockedAccount.account_type);
        if (amount > limits.maxWithdrawalPerTransaction) {
          throw new UnprocessableEntityError(
            `Withdrawal exceeds per-transaction limit of $${Number(limits.maxWithdrawalPerTransaction) / 100}`,
            'LIMIT_EXCEEDED',
          );
        }

        const dailyTotal = await getDailyCompletedTotalTx(tx, lockedAccount.id, 'WITHDRAWAL');
        if (dailyTotal + amount > limits.maxDailyWithdrawal) {
          throw new UnprocessableEntityError(
            `Withdrawal would exceed daily limit of $${Number(limits.maxDailyWithdrawal) / 100}`,
            'DAILY_LIMIT_EXCEEDED',
          );
        }

        if (lockedAccount.current_balance < amount) {
          throw new UnprocessableEntityError('Insufficient account balance', 'INSUFFICIENT_BALANCE');
        }

        let terminalId: string | null = null;
        if (input.terminalCode) {
          const terminal = await tx.atmTerminal.findUnique({
            where: { terminalCode: input.terminalCode },
          });
          if (terminal && terminal.status === 'ACTIVE') {
            terminalId = terminal.id;
          }
        }

        const updatedAccount = await tx.account.update({
          where: { id: lockedAccount.id },
          data: {
            currentBalance: { decrement: amount },
          },
        });

        const referenceNumber = generateTransactionReference('WDL');
        const createdTx = await tx.transaction.create({
          data: {
            referenceNumber,
            accountId: lockedAccount.id,
            transactionType: 'WITHDRAWAL',
            amount,
            currency: lockedAccount.currency,
            status: 'COMPLETED',
            description: input.description || 'ATM Cash Withdrawal',
            idempotencyKey: input.idempotencyKey ?? null,
            terminalId,
          },
          include: {
            account: {
              select: { id: true, userId: true, accountNumber: true, accountType: true },
            },
          },
        });

        await tx.ledgerEntry.create({
          data: {
            transactionId: createdTx.id,
            accountId: lockedAccount.id,
            entryType: 'DEBIT',
            amount,
          },
        });

        await tx.auditLog.create({
          data: {
            userId,
            action: 'ATM_WITHDRAWAL',
            entityType: 'TRANSACTION',
            entityId: createdTx.id,
            ipAddress: metadata.ipAddress,
            userAgent: metadata.userAgent,
            metadata: {
              referenceNumber,
              accountId: lockedAccount.id,
              amountCents: Number(amount),
            } satisfies Prisma.InputJsonValue,
          },
        });

        return {
          transaction: serializeTransactionRecord(createdTx, userId),
          updatedBalanceCents: serializeBigInt(updatedAccount.currentBalance),
          idempotentReplay: false,
        };
      });
    } catch (error) {
      if (
        input.idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const replay = await findIdempotentReplay(input.idempotencyKey, userId);
        if (replay) return replay;
      }
      throw error;
    }
  },

  async deposit(
    userId: string,
    input: {
      accountId?: string;
      amountCents: number;
      terminalCode?: string;
      idempotencyKey?: string;
      description?: string;
    },
    metadata: RequestMetadata,
  ) {
    const amount = parseAmountCents(input.amountCents);
    if (input.idempotencyKey) {
      const replay = await findIdempotentReplay(input.idempotencyKey, userId);
      if (replay) return replay;
    }

    const accountId = await resolveOwnedAccountId(userId, input.accountId);

    try {
      return await prisma.$transaction(async (tx) => {
        const rows = await tx.$queryRaw<LockedAccountRow[]>`
          SELECT id, user_id, account_number, account_type, currency, current_balance, status
          FROM accounts
          WHERE id = ${accountId}::uuid
          FOR UPDATE
        `;

        const lockedAccount = rows[0];
        if (!lockedAccount || lockedAccount.user_id !== userId) {
          throw new ForbiddenError('Unauthorized account access');
        }

        if (lockedAccount.status !== 'ACTIVE') {
          throw new UnprocessableEntityError(
            `Account is ${lockedAccount.status.toLowerCase()} and cannot accept deposits`,
            'ACCOUNT_NOT_ACTIVE',
          );
        }

        const limits = await getLimitsTx(tx, lockedAccount.account_type);
        if (amount > limits.maxDepositPerTransaction) {
          throw new UnprocessableEntityError(
            `Deposit exceeds per-transaction limit of $${Number(limits.maxDepositPerTransaction) / 100}`,
            'LIMIT_EXCEEDED',
          );
        }

        let terminalId: string | null = null;
        if (input.terminalCode) {
          const terminal = await tx.atmTerminal.findUnique({
            where: { terminalCode: input.terminalCode },
          });
          if (terminal && terminal.status === 'ACTIVE') {
            terminalId = terminal.id;
          }
        }

        const updatedAccount = await tx.account.update({
          where: { id: lockedAccount.id },
          data: {
            currentBalance: { increment: amount },
          },
        });

        const referenceNumber = generateTransactionReference('DEP');
        const createdTx = await tx.transaction.create({
          data: {
            referenceNumber,
            accountId: lockedAccount.id,
            transactionType: 'DEPOSIT',
            amount,
            currency: lockedAccount.currency,
            status: 'COMPLETED',
            description: input.description || 'ATM Cash Deposit',
            idempotencyKey: input.idempotencyKey ?? null,
            terminalId,
          },
          include: {
            account: {
              select: { id: true, userId: true, accountNumber: true, accountType: true },
            },
          },
        });

        await tx.ledgerEntry.create({
          data: {
            transactionId: createdTx.id,
            accountId: lockedAccount.id,
            entryType: 'CREDIT',
            amount,
          },
        });

        await tx.auditLog.create({
          data: {
            userId,
            action: 'ATM_DEPOSIT',
            entityType: 'TRANSACTION',
            entityId: createdTx.id,
            ipAddress: metadata.ipAddress,
            userAgent: metadata.userAgent,
            metadata: {
              referenceNumber,
              accountId: lockedAccount.id,
              amountCents: Number(amount),
            } satisfies Prisma.InputJsonValue,
          },
        });

        return {
          transaction: serializeTransactionRecord(createdTx, userId),
          updatedBalanceCents: serializeBigInt(updatedAccount.currentBalance),
          idempotentReplay: false,
        };
      });
    } catch (error) {
      if (
        input.idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const replay = await findIdempotentReplay(input.idempotencyKey, userId);
        if (replay) return replay;
      }
      throw error;
    }
  },

  async transfer(
    userId: string,
    input: {
      senderAccountId?: string;
      receiverAccountNumber: string;
      amountCents: number;
      idempotencyKey?: string;
      description?: string;
    },
    metadata: RequestMetadata,
  ) {
    const amount = parseAmountCents(input.amountCents);
    if (input.idempotencyKey) {
      const replay = await findIdempotentReplay(input.idempotencyKey, userId);
      if (replay) return replay;
    }

    const senderAccountId = await resolveOwnedAccountId(userId, input.senderAccountId);
    const receiverLookup = await accountRepository.findByAccountNumber(
      input.receiverAccountNumber.trim(),
    );

    if (!receiverLookup) {
      throw new NotFoundError('Destination account number not found', 'RECEIVER_NOT_FOUND');
    }

    if (receiverLookup.id === senderAccountId) {
      throw new ValidationError('Cannot transfer funds to the same account');
    }

    const orderedLockIds = [senderAccountId, receiverLookup.id].sort();

    try {
      return await prisma.$transaction(async (tx) => {
        const lockedRows = await tx.$queryRaw<LockedAccountRow[]>`
          SELECT id, user_id, account_number, account_type, currency, current_balance, status
          FROM accounts
          WHERE id IN (${orderedLockIds[0]}::uuid, ${orderedLockIds[1]}::uuid)
          ORDER BY id ASC
          FOR UPDATE
        `;

        const sender = lockedRows.find((r) => r.id === senderAccountId);
        const receiver = lockedRows.find((r) => r.id === receiverLookup.id);

        if (!sender || sender.user_id !== userId) {
          throw new ForbiddenError('Unauthorized sender account access');
        }
        if (!receiver) {
          throw new NotFoundError('Destination account not found');
        }

        if (sender.status !== 'ACTIVE') {
          throw new UnprocessableEntityError(
            `Sender account is ${sender.status.toLowerCase()}`,
            'ACCOUNT_NOT_ACTIVE',
          );
        }
        if (receiver.status !== 'ACTIVE') {
          throw new UnprocessableEntityError(
            'Destination account is not active and cannot receive transfers',
            'RECEIVER_NOT_ACTIVE',
          );
        }

        const receiverUser = await tx.user.findUnique({
          where: { id: receiver.user_id },
          select: { status: true },
        });
        if (!receiverUser || receiverUser.status !== 'ACTIVE') {
          throw new UnprocessableEntityError(
            'Destination account holder is currently inactive',
            'RECEIVER_INACTIVE',
          );
        }

        const limits = await getLimitsTx(tx, sender.account_type);
        const dailyTransferTotal = await getDailyCompletedTotalTx(tx, sender.id, 'TRANSFER');
        if (dailyTransferTotal + amount > limits.maxDailyTransfer) {
          throw new UnprocessableEntityError(
            `Transfer would exceed daily transfer limit of $${Number(limits.maxDailyTransfer) / 100}`,
            'DAILY_LIMIT_EXCEEDED',
          );
        }

        if (sender.current_balance < amount) {
          throw new UnprocessableEntityError('Insufficient account balance', 'INSUFFICIENT_BALANCE');
        }

        const updatedSender = await tx.account.update({
          where: { id: sender.id },
          data: { currentBalance: { decrement: amount } },
        });

        await tx.account.update({
          where: { id: receiver.id },
          data: { currentBalance: { increment: amount } },
        });

        const referenceNumber = generateTransactionReference('TRF');
        const createdTx = await tx.transaction.create({
          data: {
            referenceNumber,
            accountId: sender.id,
            transactionType: 'TRANSFER',
            amount,
            currency: sender.currency,
            status: 'COMPLETED',
            description:
              input.description || `Transfer to ${receiver.account_number}`,
            idempotencyKey: input.idempotencyKey ?? null,
          },
        });

        await tx.transfer.create({
          data: {
            transactionId: createdTx.id,
            senderAccountId: sender.id,
            receiverAccountId: receiver.id,
            amount,
            description: input.description ?? null,
          },
        });

        await tx.ledgerEntry.createMany({
          data: [
            {
              transactionId: createdTx.id,
              accountId: sender.id,
              entryType: 'DEBIT',
              amount,
            },
            {
              transactionId: createdTx.id,
              accountId: receiver.id,
              entryType: 'CREDIT',
              amount,
            },
          ],
        });

        await tx.auditLog.create({
          data: {
            userId,
            action: 'ATM_TRANSFER',
            entityType: 'TRANSACTION',
            entityId: createdTx.id,
            ipAddress: metadata.ipAddress,
            userAgent: metadata.userAgent,
            metadata: {
              referenceNumber,
              senderAccountId: sender.id,
              receiverAccountId: receiver.id,
              amountCents: Number(amount),
            } satisfies Prisma.InputJsonValue,
          },
        });

        const fullTx = await tx.transaction.findUniqueOrThrow({
          where: { id: createdTx.id },
          include: {
            account: {
              select: { id: true, userId: true, accountNumber: true, accountType: true },
            },
            transfer: {
              include: {
                senderAccount: { select: { id: true, userId: true, accountNumber: true } },
                receiverAccount: { select: { id: true, userId: true, accountNumber: true } },
              },
            },
          },
        });

        return {
          transaction: serializeTransactionRecord(fullTx, userId),
          updatedBalanceCents: serializeBigInt(updatedSender.currentBalance),
          idempotentReplay: false,
        };
      });
    } catch (error) {
      if (
        input.idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const replay = await findIdempotentReplay(input.idempotencyKey, userId);
        if (replay) return replay;
      }
      throw error;
    }
  },

  async listCustomerTransactions(
    userId: string,
    query: {
      page: number;
      limit: number;
      type?: TransactionType;
      status?: TransactionStatus;
      startDate?: string;
      endDate?: string;
      sortBy: 'createdAt' | 'amount';
      sortOrder: 'asc' | 'desc';
      search?: string;
    },
  ) {
    const startDate = query.startDate ? new Date(query.startDate) : undefined;
    const endDate = query.endDate ? new Date(query.endDate) : undefined;

    const { items, total } = await transactionRepository.findManyForUser({
      userId,
      page: query.page,
      limit: query.limit,
      type: query.type,
      status: query.status,
      startDate,
      endDate,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      search: query.search,
    });

    return {
      items: items.map((item) => serializeTransactionRecord(item, userId)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getCustomerTransactionById(userId: string, transactionId: string) {
    const tx = await transactionRepository.findByIdForUser(transactionId, userId);
    if (!tx) {
      throw new NotFoundError('Transaction not found');
    }

    return {
      ...serializeTransactionRecord(tx, userId),
      terminal: tx.terminal,
      ledgerEntries: tx.ledgerEntries.map((entry) => ({
        id: entry.id,
        accountId: entry.accountId,
        entryType: entry.entryType,
        amountCents: serializeBigInt(entry.amount),
        createdAt: entry.createdAt,
      })),
      transfer: tx.transfer
        ? {
            id: tx.transfer.id,
            senderAccountId: tx.transfer.senderAccountId,
            receiverAccountId: tx.transfer.receiverAccountId,
            senderAccountNumber: tx.transfer.senderAccount.accountNumber,
            senderName: `${tx.transfer.senderAccount.user.firstName} ${tx.transfer.senderAccount.user.lastName}`,
            receiverAccountNumber: tx.transfer.receiverAccount.accountNumber,
            receiverName: `${tx.transfer.receiverAccount.user.firstName} ${tx.transfer.receiverAccount.user.lastName}`,
            amountCents: serializeBigInt(tx.transfer.amount),
            description: tx.transfer.description,
          }
        : null,
    };
  },
};
