import { beforeAll, describe, expect, it } from 'vitest';
import {
  generateOpaqueToken,
  generateTransactionReference,
  hashCardNumber,
  hashSecret,
  hashSessionToken,
  maskCardLast4,
  normalizeCardNumber,
  verifySecret,
} from '../../src/utils/crypto.js';

describe('crypto utilities', () => {
  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL =
      process.env.DATABASE_URL || 'postgresql://postgres:test@localhost:5432/atm_simulator';
    process.env.SESSION_SECRET = 'unit-test-session-secret-1234567890';
    process.env.COOKIE_SECRET = 'unit-test-cookie-secret-1234567890';
    process.env.CARD_HASH_PEPPER = 'unit-test-card-pepper-1234567890';
  });

  it('normalizes card numbers by stripping spaces and dashes', () => {
    expect(normalizeCardNumber('4532 8900-1001 0001')).toBe('4532890010010001');
  });

  it('deterministically hashes normalized card numbers', () => {
    const h1 = hashCardNumber('4532 8900 1001 0001');
    const h2 = hashCardNumber('4532890010010001');
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });

  it('masks card numbers showing only last 4 digits', () => {
    expect(maskCardLast4('0001')).toBe('•••• •••• •••• 0001');
  });

  it('hashes and verifies PIN secrets with bcrypt', async () => {
    const hash = await hashSecret('1234');
    expect(hash).not.toBe('1234');
    await expect(verifySecret('1234', hash)).resolves.toBe(true);
    await expect(verifySecret('9999', hash)).resolves.toBe(false);
  });

  it('generates opaque tokens and hashes session tokens safely', () => {
    const t1 = generateOpaqueToken(32);
    const t2 = generateOpaqueToken(32);
    expect(t1).not.toBe(t2);
    expect(hashSessionToken(t1)).toHaveLength(64);
    expect(hashSessionToken(t1)).not.toBe(t1);
  });

  it('generates unique transaction references with prefix', () => {
    const ref1 = generateTransactionReference('WDL');
    const ref2 = generateTransactionReference('WDL');
    expect(ref1.startsWith('WDL-')).toBe(true);
    expect(ref1).not.toBe(ref2);
  });
});
