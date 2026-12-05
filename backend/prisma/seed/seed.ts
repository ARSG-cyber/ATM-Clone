import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import { generateTransactionReference, hashCardNumber, hashSecret } from '../../src/utils/crypto.js';

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding ATM Simulator database...');

  // 1. Transaction Limits
  await prisma.transactionLimit.upsert({
    where: { accountType: 'CHECKING' },
    update: {},
    create: {
      accountType: 'CHECKING',
      maxWithdrawalPerTransaction: 100_000n, // $1,000.00
      maxDailyWithdrawal: 250_000n, // $2,500.00
      maxDailyTransfer: 500_000n, // $5,000.00
      maxDepositPerTransaction: 1_000_000n, // $10,000.00
      currency: 'USD',
    },
  });

  await prisma.transactionLimit.upsert({
    where: { accountType: 'SAVINGS' },
    update: {},
    create: {
      accountType: 'SAVINGS',
      maxWithdrawalPerTransaction: 50_000n, // $500.00
      maxDailyWithdrawal: 150_000n, // $1,500.00
      maxDailyTransfer: 300_000n, // $3,000.00
      maxDepositPerTransaction: 1_000_000n, // $10,000.00
      currency: 'USD',
    },
  });

  // 2. Simulated ATM Terminals
  const terminals = [
    {
      terminalCode: 'ATM-NYC-001',
      name: 'Midtown Main Lobby ATM',
      location: '100 Lexington Ave, New York, NY (Simulated)',
      status: 'ACTIVE' as const,
    },
    {
      terminalCode: 'ATM-SFO-002',
      name: 'Market Street Express ATM',
      location: '450 Market St, San Francisco, CA (Simulated)',
      status: 'ACTIVE' as const,
    },
    {
      terminalCode: 'ATM-CHI-003',
      name: 'Loop Plaza Terminal',
      location: '210 S Clark St, Chicago, IL (Simulated)',
      status: 'MAINTENANCE' as const,
    },
  ];

  for (const terminal of terminals) {
    await prisma.atmTerminal.upsert({
      where: { terminalCode: terminal.terminalCode },
      update: {},
      create: terminal,
    });
  }

  const primaryTerminal = await prisma.atmTerminal.findUniqueOrThrow({
    where: { terminalCode: 'ATM-NYC-001' },
  });

  // 3. Demo Admin User
  const adminPasswordHash = await hashSecret('AdminSim#2026!');
  const admin = await prisma.user.upsert({
    where: { email: 'admin@atmsim.local' },
    update: {},
    create: {
      firstName: 'System',
      lastName: 'Administrator',
      email: 'admin@atmsim.local',
      phoneNumber: '+15550100001',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  // 4. Demo Customers
  const alice = await prisma.user.upsert({
    where: { email: 'alice.morgan@example.com' },
    update: {},
    create: {
      firstName: 'Alice',
      lastName: 'Morgan',
      email: 'alice.morgan@example.com',
      phoneNumber: '+15550101001',
      role: 'CUSTOMER',
      status: 'ACTIVE',
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob.chen@example.com' },
    update: {},
    create: {
      firstName: 'Bob',
      lastName: 'Chen',
      email: 'bob.chen@example.com',
      phoneNumber: '+15550101002',
      role: 'CUSTOMER',
      status: 'ACTIVE',
    },
  });

  const clara = await prisma.user.upsert({
    where: { email: 'clara.diaz@example.com' },
    update: {},
    create: {
      firstName: 'Clara',
      lastName: 'Diaz',
      email: 'clara.diaz@example.com',
      phoneNumber: '+15550101003',
      role: 'CUSTOMER',
      status: 'ACTIVE',
    },
  });

  // 5. Demo Accounts
  const aliceChecking = await prisma.account.upsert({
    where: { accountNumber: '401000001001' },
    update: {},
    create: {
      userId: alice.id,
      accountNumber: '401000001001',
      accountType: 'CHECKING',
      currency: 'USD',
      currentBalance: 485_000n, // $4,850.00
      status: 'ACTIVE',
    },
  });

  const aliceSavings = await prisma.account.upsert({
    where: { accountNumber: '401000001002' },
    update: {},
    create: {
      userId: alice.id,
      accountNumber: '401000001002',
      accountType: 'SAVINGS',
      currency: 'USD',
      currentBalance: 1_250_000n, // $12,500.00
      status: 'ACTIVE',
    },
  });

  const bobChecking = await prisma.account.upsert({
    where: { accountNumber: '401000002001' },
    update: {},
    create: {
      userId: bob.id,
      accountNumber: '401000002001',
      accountType: 'CHECKING',
      currency: 'USD',
      currentBalance: 320_000n, // $3,200.00
      status: 'ACTIVE',
    },
  });

  const claraChecking = await prisma.account.upsert({
    where: { accountNumber: '401000003001' },
    update: {},
    create: {
      userId: clara.id,
      accountNumber: '401000003001',
      accountType: 'CHECKING',
      currency: 'USD',
      currentBalance: 150_000n, // $1,500.00
      status: 'ACTIVE',
    },
  });

  // 6. Demo ATM Cards (fictional test card numbers, never real PANs)
  const aliceCardHash = hashCardNumber('4532890010010001');
  const bobCardHash = hashCardNumber('4532890020010002');
  const claraCardHash = hashCardNumber('4532890030010003');

  const alicePinHash = await hashSecret('1234');
  const bobPinHash = await hashSecret('5678');
  const claraPinHash = await hashSecret('9012');

  await prisma.atmCard.upsert({
    where: { cardNumberHash: aliceCardHash },
    update: {},
    create: {
      accountId: aliceChecking.id,
      cardNumberHash: aliceCardHash,
      cardNumberLast4: '0001',
      pinHash: alicePinHash,
      expiryMonth: 12,
      expiryYear: 2029,
      status: 'ACTIVE',
    },
  });

  await prisma.atmCard.upsert({
    where: { cardNumberHash: bobCardHash },
    update: {},
    create: {
      accountId: bobChecking.id,
      cardNumberHash: bobCardHash,
      cardNumberLast4: '0002',
      pinHash: bobPinHash,
      expiryMonth: 8,
      expiryYear: 2028,
      status: 'ACTIVE',
    },
  });

  await prisma.atmCard.upsert({
    where: { cardNumberHash: claraCardHash },
    update: {},
    create: {
      accountId: claraChecking.id,
      cardNumberHash: claraCardHash,
      cardNumberLast4: '0003',
      pinHash: claraPinHash,
      expiryMonth: 5,
      expiryYear: 2028,
      status: 'BLOCKED',
    },
  });

  // 7. Seed realistic sample transactions if none exist yet
  const existingTxCount = await prisma.transaction.count();
  if (existingTxCount === 0) {
    const now = new Date();
    const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

    // Opening credit for Alice Checking ($5,000) -> then $150 withdrawal -> $4,850
    const openAlice = await prisma.transaction.create({
      data: {
        referenceNumber: generateTransactionReference('DEP'),
        accountId: aliceChecking.id,
        transactionType: 'DEPOSIT',
        amount: 500_000n,
        currency: 'USD',
        status: 'COMPLETED',
        description: 'Simulated Payroll Direct Deposit',
        terminalId: primaryTerminal.id,
        createdAt: daysAgo(5),
      },
    });
    await prisma.ledgerEntry.create({
      data: {
        transactionId: openAlice.id,
        accountId: aliceChecking.id,
        entryType: 'CREDIT',
        amount: 500_000n,
        createdAt: daysAgo(5),
      },
    });

    const wdlAlice = await prisma.transaction.create({
      data: {
        referenceNumber: generateTransactionReference('WDL'),
        accountId: aliceChecking.id,
        transactionType: 'WITHDRAWAL',
        amount: 15_000n,
        currency: 'USD',
        status: 'COMPLETED',
        description: 'ATM Cash Withdrawal - Midtown',
        terminalId: primaryTerminal.id,
        createdAt: daysAgo(2),
      },
    });
    await prisma.ledgerEntry.create({
      data: {
        transactionId: wdlAlice.id,
        accountId: aliceChecking.id,
        entryType: 'DEBIT',
        amount: 15_000n,
        createdAt: daysAgo(2),
      },
    });

    // Opening for Alice Savings ($1,250,000 cents = $12,500)
    const openSavings = await prisma.transaction.create({
      data: {
        referenceNumber: generateTransactionReference('DEP'),
        accountId: aliceSavings.id,
        transactionType: 'DEPOSIT',
        amount: 1_250_000n,
        currency: 'USD',
        status: 'COMPLETED',
        description: 'Savings Reserve Funding',
        createdAt: daysAgo(4),
      },
    });
    await prisma.ledgerEntry.create({
      data: {
        transactionId: openSavings.id,
        accountId: aliceSavings.id,
        entryType: 'CREDIT',
        amount: 1_250_000n,
        createdAt: daysAgo(4),
      },
    });

    // Opening for Bob Checking ($350,000) -> Transfer $30,000 to Clara ($120,000 + $30,000 = $150,000)
    const openBob = await prisma.transaction.create({
      data: {
        referenceNumber: generateTransactionReference('DEP'),
        accountId: bobChecking.id,
        transactionType: 'DEPOSIT',
        amount: 350_000n,
        currency: 'USD',
        status: 'COMPLETED',
        description: 'Initial Simulated Deposit',
        createdAt: daysAgo(3),
      },
    });
    await prisma.ledgerEntry.create({
      data: {
        transactionId: openBob.id,
        accountId: bobChecking.id,
        entryType: 'CREDIT',
        amount: 350_000n,
        createdAt: daysAgo(3),
      },
    });

    const openClara = await prisma.transaction.create({
      data: {
        referenceNumber: generateTransactionReference('DEP'),
        accountId: claraChecking.id,
        transactionType: 'DEPOSIT',
        amount: 120_000n,
        currency: 'USD',
        status: 'COMPLETED',
        description: 'Initial Simulated Deposit',
        createdAt: daysAgo(3),
      },
    });
    await prisma.ledgerEntry.create({
      data: {
        transactionId: openClara.id,
        accountId: claraChecking.id,
        entryType: 'CREDIT',
        amount: 120_000n,
        createdAt: daysAgo(3),
      },
    });

    const trfBobClara = await prisma.transaction.create({
      data: {
        referenceNumber: generateTransactionReference('TRF'),
        accountId: bobChecking.id,
        transactionType: 'TRANSFER',
        amount: 30_000n,
        currency: 'USD',
        status: 'COMPLETED',
        description: 'Shared studio expense transfer',
        createdAt: daysAgo(1),
      },
    });
    await prisma.transfer.create({
      data: {
        transactionId: trfBobClara.id,
        senderAccountId: bobChecking.id,
        receiverAccountId: claraChecking.id,
        amount: 30_000n,
        description: 'Shared studio expense transfer',
        createdAt: daysAgo(1),
      },
    });
    await prisma.ledgerEntry.createMany({
      data: [
        {
          transactionId: trfBobClara.id,
          accountId: bobChecking.id,
          entryType: 'DEBIT',
          amount: 30_000n,
          createdAt: daysAgo(1),
        },
        {
          transactionId: trfBobClara.id,
          accountId: claraChecking.id,
          entryType: 'CREDIT',
          amount: 30_000n,
          createdAt: daysAgo(1),
        },
      ],
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'SYSTEM_SEED_COMPLETED',
        entityType: 'SYSTEM',
        metadata: {
          seededCustomers: 3,
          seededAccounts: 4,
        },
      },
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
