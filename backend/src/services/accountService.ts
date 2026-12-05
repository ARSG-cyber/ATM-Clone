import { NotFoundError } from '../errors/AppError.js';
import { accountRepository } from '../repositories/accountRepository.js';
import { cardRepository } from '../repositories/cardRepository.js';
import { limitRepository } from '../repositories/limitRepository.js';
import { maskCardLast4 } from '../utils/crypto.js';
import { serializeBigInt } from '../utils/money.js';

export const accountService = {
  async getMyAccounts(userId: string) {
    const [accounts, limits] = await Promise.all([
      accountRepository.findByUserId(userId),
      limitRepository.findAll(),
    ]);

    const limitMap = new Map(limits.map((l) => [l.accountType, l]));

    return accounts.map((account) => {
      const limit = limitMap.get(account.accountType);
      return {
        id: account.id,
        accountNumber: account.accountNumber,
        accountType: account.accountType,
        currency: account.currency,
        currentBalanceCents: serializeBigInt(account.currentBalance),
        status: account.status,
        createdAt: account.createdAt,
        updatedAt: account.updatedAt,
        limits: limit
          ? {
              maxWithdrawalPerTransactionCents: serializeBigInt(limit.maxWithdrawalPerTransaction),
              maxDailyWithdrawalCents: serializeBigInt(limit.maxDailyWithdrawal),
              maxDailyTransferCents: serializeBigInt(limit.maxDailyTransfer),
              maxDepositPerTransactionCents: serializeBigInt(limit.maxDepositPerTransaction),
            }
          : null,
        cards: account.cards.map((card) => ({
          id: card.id,
          maskedNumber: maskCardLast4(card.cardNumberLast4),
          cardNumberLast4: card.cardNumberLast4,
          expiryMonth: card.expiryMonth,
          expiryYear: card.expiryYear,
          status: card.status,
          createdAt: card.createdAt,
        })),
      };
    });
  },

  async getMyBalance(userId: string, accountId?: string) {
    const accounts = await accountRepository.findByUserId(userId);
    if (accounts.length === 0) {
      throw new NotFoundError('No accounts found for authenticated user');
    }

    const target = accountId
      ? accounts.find((acc) => acc.id === accountId)
      : accounts.find((acc) => acc.status === 'ACTIVE') ?? accounts[0];

    if (!target) {
      throw new NotFoundError('Account not found or not owned by user');
    }

    const totalBalanceCents = accounts.reduce(
      (sum, acc) => sum + acc.currentBalance,
      0n,
    );

    return {
      accountId: target.id,
      accountNumber: target.accountNumber,
      accountType: target.accountType,
      currency: target.currency,
      currentBalanceCents: serializeBigInt(target.currentBalance),
      availableBalanceCents:
        target.status === 'ACTIVE' ? serializeBigInt(target.currentBalance) : 0,
      totalBalanceCents: serializeBigInt(totalBalanceCents),
      status: target.status,
    };
  },

  async getMyCards(userId: string) {
    const cards = await cardRepository.findByUserId(userId);
    return cards.map((card) => ({
      id: card.id,
      accountId: card.accountId,
      maskedNumber: maskCardLast4(card.cardNumberLast4),
      cardNumberLast4: card.cardNumberLast4,
      expiryMonth: card.expiryMonth,
      expiryYear: card.expiryYear,
      status: card.status,
      failedPinAttempts: card.failedPinAttempts,
      lockedUntil: card.lockedUntil,
      createdAt: card.createdAt,
      account: {
        id: card.account.id,
        accountNumber: card.account.accountNumber,
        accountType: card.account.accountType,
        currency: card.account.currency,
        currentBalanceCents: serializeBigInt(card.account.currentBalance),
        status: card.account.status,
      },
    }));
  },
};
