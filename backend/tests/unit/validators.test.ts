import { describe, expect, it } from 'vitest';
import {
  changePinSchema,
  customerLoginSchema,
  transferSchema,
  withdrawSchema,
} from '../../src/validators/schemas.js';

describe('request validation schemas', () => {
  it('validates and normalizes 16-digit card login input', () => {
    const res = customerLoginSchema.safeParse({
      cardNumber: '4532 8900 1001 0001',
      pin: '1234',
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.cardNumber).toBe('4532890010010001');
    }
  });

  it('rejects invalid PIN formats', () => {
    expect(customerLoginSchema.safeParse({ cardNumber: '4532890010010001', pin: '12' }).success).toBe(
      false,
    );
    expect(
      customerLoginSchema.safeParse({ cardNumber: '4532890010010001', pin: 'abcd' }).success,
    ).toBe(false);
  });

  it('rejects negative or non-integer withdrawal amounts', () => {
    expect(withdrawSchema.safeParse({ amountCents: -100 }).success).toBe(false);
    expect(withdrawSchema.safeParse({ amountCents: 10.5 }).success).toBe(false);
    expect(withdrawSchema.safeParse({ amountCents: 5000 }).success).toBe(true);
  });

  it('rejects changePin when newPin equals currentPin', () => {
    const res = changePinSchema.safeParse({ currentPin: '1234', newPin: '1234' });
    expect(res.success).toBe(false);
  });

  it('validates transfer payloads', () => {
    expect(
      transferSchema.safeParse({
        receiverAccountNumber: '401000002001',
        amountCents: 2500,
      }).success,
    ).toBe(true);
  });
});
