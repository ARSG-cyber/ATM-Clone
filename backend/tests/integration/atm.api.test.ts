import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { hashCardNumber, hashSecret } from '../../src/utils/crypto.js';

const hasDbUrl =
  Boolean(process.env.DATABASE_URL) &&
  !process.env.DATABASE_URL?.includes('<YOUR_LOCAL_PASSWORD>');

describe.skipIf(!hasDbUrl)('ATM Simulator Backend Integration Tests', () => {
  const app = createApp();
  let aliceId: string;
  let aliceCheckingId: string;
  let aliceCardId: string;
  let bobId: string;
  let bobCheckingId: string;
  let bobCardId: string;
  let blockedCardId: string;
  let adminId: string;

  const ALICE_CARD = '4532899900010001';
  const ALICE_PIN = '1234';
  const BOB_CARD = '4532899900020002';
  const BOB_PIN = '5678';
  const BLOCKED_CARD = '4532899900030003';
  const BLOCKED_PIN = '9012';
  const ADMIN_EMAIL = 'test.admin@atmsim.local';
  const ADMIN_PASS = 'AdminTest#2026!';

  async function seedTestRecords() {
    await prisma.auditLog.deleteMany();
    await prisma.ledgerEntry.deleteMany();
    await prisma.transfer.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.session.deleteMany();
    await prisma.atmCard.deleteMany();
    await prisma.account.deleteMany();
    await prisma.user.deleteMany();
    await prisma.transactionLimit.deleteMany();

    await prisma.transactionLimit.create({
      data: {
        accountType: 'CHECKING',
        maxWithdrawalPerTransaction: 100_000n,
        maxDailyWithdrawal: 250_000n,
        maxDailyTransfer: 500_000n,
        maxDepositPerTransaction: 1_000_000n,
        currency: 'USD',
      },
    });

    const admin = await prisma.user.create({
      data: {
        firstName: 'Test',
        lastName: 'Admin',
        email: ADMIN_EMAIL,
        passwordHash: await hashSecret(ADMIN_PASS),
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });
    adminId = admin.id;

    const alice = await prisma.user.create({
      data: {
        firstName: 'Alice',
        lastName: 'Test',
        email: 'alice.test@example.com',
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
    });
    aliceId = alice.id;

    const bob = await prisma.user.create({
      data: {
        firstName: 'Bob',
        lastName: 'Test',
        email: 'bob.test@example.com',
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
    });
    bobId = bob.id;

    const aliceAcc = await prisma.account.create({
      data: {
        userId: aliceId,
        accountNumber: '401099001001',
        accountType: 'CHECKING',
        currency: 'USD',
        currentBalance: 100_000n, // $1,000.00
        status: 'ACTIVE',
      },
    });
    aliceCheckingId = aliceAcc.id;

    const bobAcc = await prisma.account.create({
      data: {
        userId: bobId,
        accountNumber: '401099002001',
        accountType: 'CHECKING',
        currency: 'USD',
        currentBalance: 50_000n, // $500.00
        status: 'ACTIVE',
      },
    });
    bobCheckingId = bobAcc.id;

    const aliceCard = await prisma.atmCard.create({
      data: {
        accountId: aliceCheckingId,
        cardNumberHash: hashCardNumber(ALICE_CARD),
        cardNumberLast4: '0001',
        pinHash: await hashSecret(ALICE_PIN),
        expiryMonth: 12,
        expiryYear: 2029,
        status: 'ACTIVE',
      },
    });
    aliceCardId = aliceCard.id;

    const bobCard = await prisma.atmCard.create({
      data: {
        accountId: bobCheckingId,
        cardNumberHash: hashCardNumber(BOB_CARD),
        cardNumberLast4: '0002',
        pinHash: await hashSecret(BOB_PIN),
        expiryMonth: 12,
        expiryYear: 2029,
        status: 'ACTIVE',
      },
    });
    bobCardId = bobCard.id;

    const blocked = await prisma.atmCard.create({
      data: {
        accountId: bobCheckingId,
        cardNumberHash: hashCardNumber(BLOCKED_CARD),
        cardNumberLast4: '0003',
        pinHash: await hashSecret(BLOCKED_PIN),
        expiryMonth: 12,
        expiryYear: 2029,
        status: 'BLOCKED',
      },
    });
    blockedCardId = blocked.id;
  }

  async function loginAsCustomer(cardNumber: string, pin: string) {
    const agent = request.agent(app);
    const res = await agent.post('/api/v1/auth/login').send({ cardNumber, pin });
    expect(res.status).toBe(200);
    const csrfToken = res.body.data.csrfToken as string;
    return { agent, csrfToken };
  }

  async function loginAsAdmin() {
    const agent = request.agent(app);
    const res = await agent
      .post('/api/v1/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASS });
    expect(res.status).toBe(200);
    const csrfToken = res.body.data.csrfToken as string;
    return { agent, csrfToken };
  }

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await seedTestRecords();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('Scenario 1: Customer cannot withdraw more than their balance', async () => {
    // Bob has $500.00 (50,000 cents), which is below the $1,000.00 per-tx limit
    const { agent, csrfToken } = await loginAsCustomer(BOB_CARD, BOB_PIN);

    const res = await agent
      .post('/api/v1/atm/withdraw')
      .set('x-csrf-token', csrfToken)
      .send({ amountCents: 75_000 }); // Balance is 50,000

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('INSUFFICIENT_BALANCE');

    const acc = await prisma.account.findUniqueOrThrow({ where: { id: bobCheckingId } });
    expect(acc.currentBalance).toBe(50_000n);
  });

  it('Scenario 2: Customer cannot transfer money from another customer account', async () => {
    const { agent, csrfToken } = await loginAsCustomer(ALICE_CARD, ALICE_PIN);

    const res = await agent
      .post('/api/v1/atm/transfer')
      .set('x-csrf-token', csrfToken)
      .send({
        senderAccountId: bobCheckingId, // Bob's account!
        receiverAccountNumber: '401099001001',
        amountCents: 10_000,
      });

    expect(res.status).toBe(403);
    const bobAcc = await prisma.account.findUniqueOrThrow({ where: { id: bobCheckingId } });
    expect(bobAcc.currentBalance).toBe(50_000n);
  });

  it('Scenario 3: Blocked card cannot authenticate', async () => {
    expect(blockedCardId).toBeDefined();
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ cardNumber: BLOCKED_CARD, pin: BLOCKED_PIN });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CARD_BLOCKED');
  });

  it('Scenario 4: Invalid PIN cannot authenticate', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ cardNumber: ALICE_CARD, pin: '0000' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('Scenario 5: Repeated invalid PIN attempts cause temporary card lock', async () => {
    for (let i = 0; i < 4; i += 1) {
      const attempt = await request(app)
        .post('/api/v1/auth/login')
        .send({ cardNumber: ALICE_CARD, pin: '9999' });
      expect(attempt.status).toBe(401);
    }

    const fifthAttempt = await request(app)
      .post('/api/v1/auth/login')
      .send({ cardNumber: ALICE_CARD, pin: '9999' });
    expect(fifthAttempt.status).toBe(429);
    expect(fifthAttempt.body.error.code).toBe('CARD_LOCKED');

    // Even valid PIN is blocked while card is locked
    const validPinDuringLock = await request(app)
      .post('/api/v1/auth/login')
      .send({ cardNumber: ALICE_CARD, pin: ALICE_PIN });
    expect(validPinDuringLock.status).toBe(429);
    expect(validPinDuringLock.body.error.code).toBe('CARD_LOCKED');

    const card = await prisma.atmCard.findUniqueOrThrow({ where: { id: aliceCardId } });
    expect(card.failedPinAttempts).toBe(5);
    expect(card.lockedUntil).not.toBeNull();
  });

  it('Scenario 6: Transaction cannot be processed twice with the same idempotency key', async () => {
    const { agent, csrfToken } = await loginAsCustomer(ALICE_CARD, ALICE_PIN);
    const idempotencyKey = 'idem-wdl-test-0001';

    const first = await agent
      .post('/api/v1/atm/withdraw')
      .set('x-csrf-token', csrfToken)
      .send({ amountCents: 20_000, idempotencyKey });
    expect(first.status).toBe(201);
    expect(first.body.data.updatedBalanceCents).toBe(80_000);

    const second = await agent
      .post('/api/v1/atm/withdraw')
      .set('x-csrf-token', csrfToken)
      .send({ amountCents: 20_000, idempotencyKey });
    expect(second.status).toBe(200);
    expect(second.body.data.idempotentReplay).toBe(true);
    expect(second.body.data.transaction.id).toBe(first.body.data.transaction.id);

    const acc = await prisma.account.findUniqueOrThrow({ where: { id: aliceCheckingId } });
    expect(acc.currentBalance).toBe(80_000n);
  });

  it('Scenario 7: Failed transfer must not debit only one account', async () => {
    const { agent, csrfToken } = await loginAsCustomer(ALICE_CARD, ALICE_PIN);

    // Freeze Bob's account so transfer fails mid-validation
    await prisma.account.update({
      where: { id: bobCheckingId },
      data: { status: 'FROZEN' },
    });

    const res = await agent
      .post('/api/v1/atm/transfer')
      .set('x-csrf-token', csrfToken)
      .send({
        receiverAccountNumber: '401099002001',
        amountCents: 25_000,
      });

    expect(res.status).toBe(422);

    const aliceAcc = await prisma.account.findUniqueOrThrow({ where: { id: aliceCheckingId } });
    const bobAcc = await prisma.account.findUniqueOrThrow({ where: { id: bobCheckingId } });
    expect(aliceAcc.currentBalance).toBe(100_000n);
    expect(bobAcc.currentBalance).toBe(50_000n);
  });

  it('Scenario 8: Completed transfer has balanced ledger entries', async () => {
    const { agent, csrfToken } = await loginAsCustomer(ALICE_CARD, ALICE_PIN);

    const res = await agent
      .post('/api/v1/atm/transfer')
      .set('x-csrf-token', csrfToken)
      .send({
        receiverAccountNumber: '401099002001',
        amountCents: 30_000,
        description: 'Rent split',
      });

    expect(res.status).toBe(201);
    const txId = res.body.data.transaction.id as string;

    const entries = await prisma.ledgerEntry.findMany({
      where: { transactionId: txId },
    });
    expect(entries).toHaveLength(2);

    const totalDebits = entries
      .filter((e) => e.entryType === 'DEBIT')
      .reduce((sum, e) => sum + e.amount, 0n);
    const totalCredits = entries
      .filter((e) => e.entryType === 'CREDIT')
      .reduce((sum, e) => sum + e.amount, 0n);

    expect(totalDebits).toBe(30_000n);
    expect(totalCredits).toBe(30_000n);
    expect(totalDebits).toBe(totalCredits);
  });

  it('Scenario 9: Customers cannot access admin APIs', async () => {
    const { agent, csrfToken } = await loginAsCustomer(ALICE_CARD, ALICE_PIN);

    const dashRes = await agent.get('/api/v1/admin/dashboard');
    expect(dashRes.status).toBe(403);

    const createRes = await agent
      .post('/api/v1/admin/customers')
      .set('x-csrf-token', csrfToken)
      .send({
        firstName: 'Evil',
        lastName: 'User',
        email: 'evil@example.com',
      });
    expect(createRes.status).toBe(403);
  });

  it('Scenario 10: Customers cannot view other customers transactions', async () => {
    const { agent: bobAgent, csrfToken: bobCsrf } = await loginAsCustomer(BOB_CARD, BOB_PIN);
    const bobDeposit = await bobAgent
      .post('/api/v1/atm/deposit')
      .set('x-csrf-token', bobCsrf)
      .send({ amountCents: 10_000 });
    expect(bobDeposit.status).toBe(201);
    const bobTxId = bobDeposit.body.data.transaction.id as string;

    const { agent: aliceAgent } = await loginAsCustomer(ALICE_CARD, ALICE_PIN);
    const aliceViewBobTx = await aliceAgent.get(`/api/v1/atm/transactions/${bobTxId}`);
    expect(aliceViewBobTx.status).toBe(404);
  });

  it('Prevents race condition on concurrent withdrawals', async () => {
    const { agent, csrfToken } = await loginAsCustomer(ALICE_CARD, ALICE_PIN);

    // Balance is 100,000 ($1,000). Two concurrent withdrawals of 75,000 ($750) each.
    const [r1, r2] = await Promise.all([
      agent.post('/api/v1/atm/withdraw').set('x-csrf-token', csrfToken).send({ amountCents: 75_000 }),
      agent.post('/api/v1/atm/withdraw').set('x-csrf-token', csrfToken).send({ amountCents: 75_000 }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 422]);

    const aliceAcc = await prisma.account.findUniqueOrThrow({ where: { id: aliceCheckingId } });
    expect(aliceAcc.currentBalance).toBe(25_000n);
  });

  it('Enforces CSRF token on cookie-authenticated mutations', async () => {
    const { agent } = await loginAsCustomer(ALICE_CARD, ALICE_PIN);
    const res = await agent.post('/api/v1/atm/deposit').send({ amountCents: 5_000 });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_ERROR');
  });

  it('Admin can view dashboard, manage cards, and review audit logs', async () => {
    const { agent, csrfToken } = await loginAsAdmin();
    expect(adminId).toBeDefined();
    expect(bobCardId).toBeDefined();

    const dash = await agent.get('/api/v1/admin/dashboard');
    expect(dash.status).toBe(200);
    expect(dash.body.data.metrics.totalCustomers).toBe(2);

    const blockRes = await agent
      .patch(`/api/v1/admin/cards/${bobCardId}/status`)
      .set('x-csrf-token', csrfToken)
      .send({ status: 'BLOCKED' });
    expect(blockRes.status).toBe(200);
    expect(blockRes.body.data.status).toBe('BLOCKED');

    const logsRes = await agent.get('/api/v1/admin/audit-logs');
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.data.length).toBeGreaterThan(0);
  });
});
