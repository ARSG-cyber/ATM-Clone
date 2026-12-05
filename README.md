# VaultLine ATM Simulator

A full-stack **educational ATM Simulator** web application built with React 19, TypeScript, Tailwind CSS 4, Node.js, Express, PostgreSQL, and Prisma ORM.

> [!IMPORTANT]
> This is an **educational simulation**. It uses fictional customers, simulated account balances, and test ATM cards. It does not connect to real banking networks or process real financial transactions. Never enter real bank credentials.

---

## Features

### Customer ATM Portal
- **Card + PIN Authentication**: Login with simulated 16-digit card number and PIN, protected by failed-attempt lockouts (5 attempts -> 15-minute lock) and HttpOnly session cookies.
- **Dashboard**: Portfolio & available balances, masked virtual ATM card preview, cash-flow area chart (Recharts), quick ATM actions, and recent transactions.
- **ATM Operations**:
  - **Withdraw**: Quick-cash presets, per-transaction and daily limit enforcement, atomic row-locked balance checks (`SELECT ... FOR UPDATE`).
  - **Deposit**: Instant simulated deposits with idempotency keys and receipt generation.
  - **Transfer**: Account-to-account simulated transfers with balanced double-entry `DEBIT` / `CREDIT` ledger entries.
- **Transaction History & Receipts**: Filter, search, sort, paginate, and inspect full ledger movements.
- **Card & Security Settings**: View masked cards, update contact info, and change ATM PIN securely.

### Administrator Console (`/admin/login`)
- **System Dashboard**: Total customers, accounts, simulated liquidity, daily deposits/withdrawals, 7-day volume chart, and recent activity.
- **Customer & Account Management**: Create customers, open checking/savings accounts, suspend/activate customers, and freeze/reactivate accounts.
- **Card Management**: Issue new simulated cards with initial PINs and block/unblock cards.
- **Global Transactions, Audit Logs & Settings**: Search all transactions, audit security events, and tune per-account-type transaction limits.

---

## Technology Stack

- **Frontend**: React 19, TypeScript 6, Vite 8, Tailwind CSS 4, React Router 7, Zustand 5, Axios, React Hook Form, Zod, Framer Motion, Lucide React, Recharts, Sonner.
- **Backend**: Node.js, Express.js, TypeScript, Prisma ORM, PostgreSQL, Zod, bcryptjs, Helmet, CORS, express-rate-limit, Pino.
- **Testing**: Vitest, Supertest, React Testing Library, jsdom.

---

## Local Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
1. Edit `backend/.env` (created from `backend/.env.example`) and enter your local PostgreSQL password:
   ```env
   DATABASE_URL="postgresql://postgres:<YOUR_LOCAL_PASSWORD>@localhost:5432/atm_simulator?schema=public"
   ```
2. Ensure `frontend/.env` has:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api/v1
   ```

### 3. Prepare PostgreSQL Database
Create the `atm_simulator` database in PostgreSQL, then run migrations and seed data:
```bash
npm run db:migrate
npm run db:seed
```

### 4. Start the Application
```bash
# Terminal 1: Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2: Frontend App (http://localhost:5173)
npm run dev:frontend
```

---

## Development-Only Demo Credentials

> [!NOTE]
> The credentials below are fictional demo accounts created by `npm run db:seed` for local educational testing only.

### Demo Customers (`/login`)
| Customer | Simulated Card Number | PIN | Primary Balance | Status |
| --- | --- | --- | --- | --- |
| **Alice Morgan** | `4532 8900 1001 0001` | `1234` | `$4,850.00` (Checking) / `$12,500.00` (Savings) | `ACTIVE` |
| **Bob Chen** | `4532 8900 2001 0002` | `5678` | `$3,200.00` (Checking) | `ACTIVE` |
| **Clara Diaz** | `4532 8900 3001 0003` | `9012` | `$1,500.00` (Checking) | `BLOCKED` (for testing blocked card rejection) |

### Demo Administrator (`/admin/login`)
- **Email**: `admin@atmsim.local`
- **Password**: `AdminSim#2026!`

---

## Verification Scripts

```bash
npm run lint
npm run build:frontend
npm run build:backend
npm run test:frontend
npm run test:backend
```

## Documentation

- [Software Requirements Specification](docs/SRS.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [REST API Documentation](docs/API_DOCUMENTATION.md)
- [Security Architecture](docs/SECURITY.md)
- [Testing Guide](docs/TESTING.md)
- [Deployment & Setup](docs/DEPLOYMENT.md)
- [Development Guide](docs/DEVELOPMENT_GUIDE.md)
