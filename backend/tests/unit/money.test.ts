import { describe, expect, it } from 'vitest';
import { ValidationError } from '../../src/errors/AppError.js';
import { formatCentsForDisplay, parseAmountCents, serializeBigInt } from '../../src/utils/money.js';

describe('money utilities', () => {
  it('parses valid positive integer minor units into bigint', () => {
    expect(parseAmountCents(10050)).toBe(10050n);
    expect(parseAmountCents('2500')).toBe(2500n);
    expect(parseAmountCents(1n)).toBe(1n);
  });

  it('rejects zero, negative, and floating-point amounts', () => {
    expect(() => parseAmountCents(0)).toThrow(ValidationError);
    expect(() => parseAmountCents(-500)).toThrow(ValidationError);
    expect(() => parseAmountCents(12.34)).toThrow(ValidationError);
    expect(() => parseAmountCents('12.34')).toThrow(ValidationError);
    expect(() => parseAmountCents('-100')).toThrow(ValidationError);
  });

  it('serializes bigint to number and formats USD currency', () => {
    expect(serializeBigInt(485000n)).toBe(485000);
    expect(formatCentsForDisplay(10050n)).toBe('$100.50');
  });
});
