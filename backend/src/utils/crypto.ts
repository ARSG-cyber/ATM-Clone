import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { AUTH_CONSTANTS } from '../constants/index.js';
import { getEnv } from '../config/env.js';

export function normalizeCardNumber(cardNumber: string): string {
  return cardNumber.replace(/[\s-]/g, '');
}

export function hashCardNumber(cardNumber: string): string {
  const normalized = normalizeCardNumber(cardNumber);
  const { CARD_HASH_PEPPER } = getEnv();
  return crypto.createHmac('sha256', CARD_HASH_PEPPER).update(normalized).digest('hex');
}

export function maskCardLast4(last4: string): string {
  return `•••• •••• •••• ${last4}`;
}

export async function hashSecret(secret: string): Promise<string> {
  return bcrypt.hash(secret, AUTH_CONSTANTS.BCRYPT_SALT_ROUNDS);
}

export async function verifySecret(secret: string, hash: string): Promise<boolean> {
  return bcrypt.compare(secret, hash);
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function hashSessionToken(token: string): string {
  const { SESSION_SECRET } = getEnv();
  return crypto.createHmac('sha256', SESSION_SECRET).update(token).digest('hex');
}

export function generateTransactionReference(prefix = 'TXN'): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${timestamp}-${randomPart}`;
}
