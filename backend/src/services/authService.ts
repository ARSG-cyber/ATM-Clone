import type { Prisma } from '@prisma/client';
import { getEnv } from '../config/env.js';
import { AUTH_CONSTANTS } from '../constants/index.js';
import {
  ForbiddenError,
  NotFoundError,
  TooManyRequestsError,
  UnauthorizedError,
} from '../errors/AppError.js';
import { accountRepository } from '../repositories/accountRepository.js';
import { auditLogRepository } from '../repositories/auditLogRepository.js';
import { cardRepository } from '../repositories/cardRepository.js';
import { sessionRepository } from '../repositories/sessionRepository.js';
import { userRepository } from '../repositories/userRepository.js';
import type { RequestMetadata } from '../types/index.js';
import {
  generateOpaqueToken,
  hashCardNumber,
  hashSecret,
  hashSessionToken,
  maskCardLast4,
  verifySecret,
} from '../utils/crypto.js';
import { serializeBigInt } from '../utils/money.js';

export function serializeAccountSummary(account: {
  id: string;
  accountNumber: string;
  accountType: string;
  currency: string;
  currentBalance: bigint;
  status: string;
  createdAt: Date;
}) {
  return {
    id: account.id,
    accountNumber: account.accountNumber,
    accountType: account.accountType,
    currency: account.currency,
    currentBalanceCents: serializeBigInt(account.currentBalance),
    status: account.status,
    createdAt: account.createdAt,
  };
}

export const authService = {
  async loginCustomer(cardNumber: string, pin: string, metadata: RequestMetadata) {
    const cardNumberHash = hashCardNumber(cardNumber);
    const card = await cardRepository.findByCardNumberHash(cardNumberHash);

    if (!card) {
      await auditLogRepository.create({
        action: 'AUTH_LOGIN_FAILED',
        entityType: 'ATM_CARD',
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        metadata: { reason: 'CARD_NOT_FOUND' } satisfies Prisma.InputJsonValue,
      });
      throw new UnauthorizedError('Invalid card number or PIN', 'INVALID_CREDENTIALS');
    }

    const now = new Date();
    if (card.lockedUntil && card.lockedUntil > now) {
      await auditLogRepository.create({
        userId: card.account.userId,
        action: 'AUTH_LOGIN_BLOCKED_LOCKED',
        entityType: 'ATM_CARD',
        entityId: card.id,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });
      throw new TooManyRequestsError(
        `Card is temporarily locked until ${card.lockedUntil.toISOString()} due to repeated failed PIN attempts.`,
        'CARD_LOCKED',
      );
    }

    const isExpired =
      card.status === 'EXPIRED' ||
      card.expiryYear < now.getUTCFullYear() ||
      (card.expiryYear === now.getUTCFullYear() && card.expiryMonth < now.getUTCMonth() + 1);

    if (card.status === 'BLOCKED') {
      await auditLogRepository.create({
        userId: card.account.userId,
        action: 'AUTH_LOGIN_REJECTED_CARD_BLOCKED',
        entityType: 'ATM_CARD',
        entityId: card.id,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });
      throw new ForbiddenError('This ATM card has been blocked. Contact support.', 'CARD_BLOCKED');
    }

    if (isExpired) {
      throw new ForbiddenError('This ATM card has expired.', 'CARD_EXPIRED');
    }

    if (card.account.user.role !== 'CUSTOMER' || card.account.user.status !== 'ACTIVE') {
      throw new ForbiddenError('Customer profile is suspended or inactive.', 'USER_INACTIVE');
    }

    if (card.account.status !== 'ACTIVE') {
      throw new ForbiddenError(
        `Account is currently ${card.account.status.toLowerCase()}.`,
        'ACCOUNT_INACTIVE',
      );
    }

    const pinValid = await verifySecret(pin, card.pinHash);
    if (!pinValid) {
      const nextAttempts = (card.lockedUntil && card.lockedUntil <= now ? 0 : card.failedPinAttempts) + 1;
      const shouldLock = nextAttempts >= AUTH_CONSTANTS.MAX_FAILED_PIN_ATTEMPTS;
      const lockedUntil = shouldLock
        ? new Date(Date.now() + AUTH_CONSTANTS.PIN_LOCK_DURATION_MINUTES * 60_000)
        : null;

      await cardRepository.recordFailedAttempt(card.id, nextAttempts, lockedUntil);

      await auditLogRepository.create({
        userId: card.account.userId,
        action: shouldLock ? 'AUTH_CARD_LOCKED' : 'AUTH_LOGIN_FAILED_PIN',
        entityType: 'ATM_CARD',
        entityId: card.id,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        metadata: {
          failedAttempts: nextAttempts,
          locked: shouldLock,
        } satisfies Prisma.InputJsonValue,
      });

      if (shouldLock) {
        throw new TooManyRequestsError(
          `Maximum failed PIN attempts reached. Card locked for ${AUTH_CONSTANTS.PIN_LOCK_DURATION_MINUTES} minutes.`,
          'CARD_LOCKED',
        );
      }

      throw new UnauthorizedError('Invalid card number or PIN', 'INVALID_CREDENTIALS');
    }

    if (card.failedPinAttempts > 0 || card.lockedUntil) {
      await cardRepository.resetFailedAttempts(card.id);
    }

    const env = getEnv();
    const rawSessionToken = generateOpaqueToken(32);
    const tokenHash = hashSessionToken(rawSessionToken);
    const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);

    await sessionRepository.create({
      userId: card.account.userId,
      tokenHash,
      expiresAt,
    });

    await auditLogRepository.create({
      userId: card.account.userId,
      action: 'AUTH_LOGIN_SUCCESS',
      entityType: 'USER',
      entityId: card.account.userId,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
      metadata: {
        cardId: card.id,
        cardLast4: card.cardNumberLast4,
      } satisfies Prisma.InputJsonValue,
    });

    const accounts = await accountRepository.findByUserId(card.account.userId);

    return {
      rawSessionToken,
      expiresAt,
      user: {
        id: card.account.user.id,
        firstName: card.account.user.firstName,
        lastName: card.account.user.lastName,
        email: card.account.user.email,
        phoneNumber: card.account.user.phoneNumber,
        role: card.account.user.role,
        status: card.account.user.status,
      },
      accounts: accounts.map(serializeAccountSummary),
      activeCard: {
        id: card.id,
        maskedNumber: maskCardLast4(card.cardNumberLast4),
        cardNumberLast4: card.cardNumberLast4,
        expiryMonth: card.expiryMonth,
        expiryYear: card.expiryYear,
        status: card.status,
      },
    };
  },

  async loginAdmin(email: string, password: string, metadata: RequestMetadata) {
    const user = await userRepository.findByEmailWithAuth(email);
    if (!user || user.role !== 'ADMIN' || !user.passwordHash) {
      await auditLogRepository.create({
        action: 'ADMIN_LOGIN_FAILED',
        entityType: 'USER',
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
        metadata: { email } satisfies Prisma.InputJsonValue,
      });
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    if (user.status !== 'ACTIVE') {
      throw new ForbiddenError('Administrator account is not active', 'ACCOUNT_INACTIVE');
    }

    const passwordValid = await verifySecret(password, user.passwordHash);
    if (!passwordValid) {
      await auditLogRepository.create({
        userId: user.id,
        action: 'ADMIN_LOGIN_FAILED_PASSWORD',
        entityType: 'USER',
        entityId: user.id,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const env = getEnv();
    const rawSessionToken = generateOpaqueToken(32);
    const tokenHash = hashSessionToken(rawSessionToken);
    const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);

    await sessionRepository.create({
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    await auditLogRepository.create({
      userId: user.id,
      action: 'ADMIN_LOGIN_SUCCESS',
      entityType: 'USER',
      entityId: user.id,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
    });

    return {
      rawSessionToken,
      expiresAt,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role,
        status: user.status,
      },
    };
  },

  async logout(sessionId: string | undefined, userId: string | undefined, metadata: RequestMetadata) {
    if (sessionId) {
      await sessionRepository.revokeById(sessionId).catch(() => undefined);
    }
    if (userId) {
      await auditLogRepository.create({
        userId,
        action: 'AUTH_LOGOUT',
        entityType: 'SESSION',
        entityId: sessionId ?? null,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });
    }
  },

  async getMe(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('Authenticated user not found');
    }

    if (user.role === 'CUSTOMER') {
      const accounts = await accountRepository.findByUserId(user.id);
      return {
        user,
        accounts: accounts.map(serializeAccountSummary),
      };
    }

    return {
      user,
      accounts: [],
    };
  },

  async changePin(
    userId: string,
    currentPin: string,
    newPin: string,
    metadata: RequestMetadata,
  ) {
    const card = await cardRepository.findPrimaryActiveByUserId(userId);
    if (!card) {
      throw new NotFoundError('No active ATM card found for this customer');
    }

    const valid = await verifySecret(currentPin, card.pinHash);
    if (!valid) {
      await auditLogRepository.create({
        userId,
        action: 'PIN_CHANGE_FAILED',
        entityType: 'ATM_CARD',
        entityId: card.id,
        ipAddress: metadata.ipAddress,
        userAgent: metadata.userAgent,
      });
      throw new UnauthorizedError('Current PIN is incorrect', 'INVALID_PIN');
    }

    const newPinHash = await hashSecret(newPin);
    await cardRepository.updatePinHash(card.id, newPinHash);

    await auditLogRepository.create({
      userId,
      action: 'PIN_CHANGED',
      entityType: 'ATM_CARD',
      entityId: card.id,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
      metadata: { cardLast4: card.cardNumberLast4 } satisfies Prisma.InputJsonValue,
    });

    return {
      cardId: card.id,
      cardNumberLast4: card.cardNumberLast4,
      updated: true,
    };
  },
};
