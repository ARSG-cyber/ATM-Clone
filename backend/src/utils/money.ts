import { ValidationError } from '../errors/AppError.js';

/**
 * Converts a positive minor-unit integer/BigInt string or number into BigInt cents.
 * Never performs floating-point arithmetic.
 */
export function parseAmountCents(value: number | bigint | string): bigint {
  if (typeof value === 'bigint') {
    if (value <= 0n) {
      throw new ValidationError('Amount must be greater than zero');
    }
    return value;
  }

  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value) || value <= 0) {
      throw new ValidationError('Amount must be a positive integer in minor units (cents)');
    }
    return BigInt(value);
  }

  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new ValidationError('Amount must be a valid positive integer in cents');
  }
  const parsed = BigInt(trimmed);
  if (parsed <= 0n) {
    throw new ValidationError('Amount must be greater than zero');
  }
  return parsed;
}

export function serializeBigInt(value: bigint): number {
  return Number(value);
}

export function formatCentsForDisplay(cents: bigint | number, currency = 'USD'): string {
  const numeric = typeof cents === 'bigint' ? Number(cents) : cents;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(numeric / 100);
}
