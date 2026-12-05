import { z } from 'zod';

const cardNumberSchema = z
  .string()
  .trim()
  .transform((val) => val.replace(/[\s-]/g, ''))
  .refine((val) => /^\d{16}$/.test(val), 'Card number must be 16 digits');

const pinSchema = z
  .string()
  .trim()
  .regex(/^\d{4,6}$/, 'PIN must be 4 to 6 digits');

const uuidSchema = z.string().uuid('Invalid UUID identifier');

const positiveAmountCentsSchema = z
  .number()
  .int('Amount must be an integer in cents')
  .positive('Amount must be greater than zero')
  .max(100_000_000, 'Amount exceeds maximum single operation threshold');

export const customerLoginSchema = z.object({
  cardNumber: cardNumberSchema,
  pin: pinSchema,
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const changePinSchema = z
  .object({
    currentPin: pinSchema,
    newPin: pinSchema,
  })
  .refine((data) => data.currentPin !== data.newPin, {
    message: 'New PIN must be different from your current PIN',
    path: ['newPin'],
  });

export const withdrawSchema = z.object({
  accountId: uuidSchema.optional(),
  amountCents: positiveAmountCentsSchema,
  terminalCode: z.string().trim().min(2).max(32).optional(),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
  description: z.string().trim().max(255).optional(),
});

export const depositSchema = z.object({
  accountId: uuidSchema.optional(),
  amountCents: positiveAmountCentsSchema,
  terminalCode: z.string().trim().min(2).max(32).optional(),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
  description: z.string().trim().max(255).optional(),
});

export const transferSchema = z.object({
  senderAccountId: uuidSchema.optional(),
  receiverAccountNumber: z
    .string()
    .trim()
    .min(6, 'Destination account number is required')
    .max(32),
  amountCents: positiveAmountCentsSchema,
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
  description: z.string().trim().max(255).optional(),
});

export const transactionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  type: z.enum(['DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'REVERSAL']).optional(),
  status: z.enum(['PENDING', 'COMPLETED', 'FAILED', 'REVERSED']).optional(),
  startDate: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  endDate: z.string().datetime({ offset: true }).optional().or(z.string().date().optional()),
  sortBy: z.enum(['createdAt', 'amount']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().trim().max(64).optional(),
});

export const updateProfileSchema = z
  .object({
    firstName: z.string().trim().min(1).max(100).optional(),
    lastName: z.string().trim().min(1).max(100).optional(),
    phoneNumber: z
      .string()
      .trim()
      .regex(/^\+?[1-9]\d{6,14}$/, 'Invalid phone number format')
      .nullable()
      .optional(),
  })
  .refine(
    (data) =>
      data.firstName !== undefined ||
      data.lastName !== undefined ||
      data.phoneNumber !== undefined,
    { message: 'At least one field must be provided for update' },
  );

export const idParamSchema = z.object({
  id: uuidSchema,
});

export const adminCreateCustomerSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().toLowerCase(),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^\+?[1-9]\d{6,14}$/, 'Invalid phone number format')
    .optional(),
  initialAccountType: z.enum(['SAVINGS', 'CHECKING']).default('CHECKING'),
  initialDepositCents: z.number().int().min(0).max(100_000_000).default(0),
});

export const adminUpdateCustomerSchema = z.object({
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^\+?[1-9]\d{6,14}$/, 'Invalid phone number format')
    .nullable()
    .optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'DISABLED']).optional(),
});

export const adminCreateAccountSchema = z.object({
  userId: uuidSchema,
  accountType: z.enum(['SAVINGS', 'CHECKING']).default('CHECKING'),
  initialBalanceCents: z.number().int().min(0).max(100_000_000).default(0),
});

export const adminUpdateAccountStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'FROZEN', 'CLOSED']),
});

export const adminIssueCardSchema = z.object({
  accountId: uuidSchema,
  pin: pinSchema,
  expiryYears: z.number().int().min(1).max(10).default(4),
});

export const adminUpdateCardStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'BLOCKED', 'EXPIRED']),
});

export const adminCustomerQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'DISABLED']).optional(),
});

export const adminAccountQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['ACTIVE', 'FROZEN', 'CLOSED']).optional(),
  accountType: z.enum(['SAVINGS', 'CHECKING']).optional(),
});

export const adminCardQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(['ACTIVE', 'BLOCKED', 'EXPIRED']).optional(),
  search: z.string().trim().max(64).optional(),
});

export const adminTransactionQuerySchema = transactionQuerySchema.extend({
  customerId: uuidSchema.optional(),
  accountId: uuidSchema.optional(),
});

export const adminAuditLogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  action: z.string().trim().max(100).optional(),
  entityType: z.string().trim().max(60).optional(),
  userId: uuidSchema.optional(),
});

export const adminUpdateLimitSchema = z.object({
  maxWithdrawalPerTransaction: positiveAmountCentsSchema,
  maxDailyWithdrawal: positiveAmountCentsSchema,
  maxDailyTransfer: positiveAmountCentsSchema,
  maxDepositPerTransaction: positiveAmountCentsSchema,
});
