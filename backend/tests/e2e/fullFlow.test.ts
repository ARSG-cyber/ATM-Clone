import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { hashSecret } from '../../src/utils/crypto.js';

const hasDbUrl =
  Boolean(process.env.DATABASE_URL) &&
  !process.env.DATABASE_URL?.includes('<YOUR_LOCAL_PASSWORD>');

describe.skipIf(!hasDbUrl)('ATM Simulator End-to-End Lifecycle', () => {
  const app = createApp();
  const ADMIN_EMAIL = 'e2e.admin@atmsim.local';
  const ADMIN_PASS = 'E2EAdmin#2026!';

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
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

    await prisma.user.create({
      data: {
        firstName: 'E2E',
        lastName: 'Admin',
        email: ADMIN_EMAIL,
        passwordHash: await hashSecret(ADMIN_PASS),
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('completes full admin onboarding -> customer ATM operations -> PIN change -> logout', async () => {
    const adminAgent = request.agent(app);
    const adminLogin = await adminAgent
      .post('/api/v1/admin/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASS });
    expect(adminLogin.status).toBe(200);
    const adminCsrf = adminLogin.body.data.csrfToken as string;

    // 1. Admin creates customer with initial deposit
    const createCust = await adminAgent
      .post('/api/v1/admin/customers')
      .set('x-csrf-token', adminCsrf)
      .send({
        firstName: 'Jordan',
        lastName: 'Lee',
        email: 'jordan.lee@example.com',
        initialAccountType: 'CHECKING',
        initialDepositCents: 200_000,
      });
    expect(createCust.status).toBe(201);
    const accountId = createCust.body.data.account.id as string;

    // 2. Admin issues ATM card with PIN 4321
    const issueCard = await adminAgent
      .post('/api/v1/admin/cards')
      .set('x-csrf-token', adminCsrf)
      .send({
        accountId,
        pin: '4321',
        expiryYears: 4,
      });
    expect(issueCard.status).toBe(201);
    const cardNumber = issueCard.body.data.issuedCardNumber as string;

    // 3. Customer logs in with issued card & PIN
    const custAgent = request.agent(app);
    const custLogin = await custAgent
      .post('/api/v1/auth/login')
      .send({ cardNumber, pin: '4321' });
    expect(custLogin.status).toBe(200);
    const custCsrf = custLogin.body.data.csrfToken as string;

    // 4. Customer deposits $150 and withdraws $50
    const depRes = await custAgent
      .post('/api/v1/atm/deposit')
      .set('x-csrf-token', custCsrf)
      .send({ amountCents: 15_000 });
    expect(depRes.status).toBe(201);
    expect(depRes.body.data.updatedBalanceCents).toBe(215_000);

    const wdlRes = await custAgent
      .post('/api/v1/atm/withdraw')
      .set('x-csrf-token', custCsrf)
      .send({ amountCents: 5_000 });
    expect(wdlRes.status).toBe(201);
    expect(wdlRes.body.data.updatedBalanceCents).toBe(210_000);

    // 5. Customer changes PIN to 8765 and re-authenticates
    const pinRes = await custAgent
      .post('/api/v1/auth/change-pin')
      .set('x-csrf-token', custCsrf)
      .send({ currentPin: '4321', newPin: '8765' });
    expect(pinRes.status).toBe(200);

    const logoutRes = await custAgent
      .post('/api/v1/auth/logout')
      .set('x-csrf-token', custCsrf);
    expect(logoutRes.status).toBe(200);

    const reLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ cardNumber, pin: '8765' });
    expect(reLogin.status).toBe(200);
  });
});
