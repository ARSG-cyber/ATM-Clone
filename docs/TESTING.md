# Testing Guide

## 1. Testing Strategy

VaultLine ATM Simulator uses **Vitest** across both workspaces:

1. **Backend Unit Tests (`backend/tests/unit/`)**:
   - `crypto.test.ts`: Card normalization, HMAC hashing, masking, bcrypt verification, session token hashing, reference generation.
   - `money.test.ts`: Integer minor-unit parsing, negative/float rejection, currency formatting.
   - `validators.test.ts`: Zod schema validation for auth and ATM payloads.
2. **Backend Integration Tests (`backend/tests/integration/atm.api.test.ts`)**:
   - Uses `supertest` against the real Express app and PostgreSQL database.
   - Verifies all 10 critical security and financial integrity scenarios:
     1. Insufficient balance withdrawal rejection (`422`)
     2. Cross-customer transfer rejection (`403`)
     3. Blocked card login rejection (`403`)
     4. Invalid PIN login rejection (`401`)
     5. 5 failed PIN attempts triggering temporary card lockout (`429`)
     6. Idempotency key replay protection (no double debit)
     7. Failed transfer atomicity (neither account debited)
     8. Completed transfer balanced `DEBIT` + `CREDIT` ledger entries
     9. Customer blocked from admin endpoints (`403`)
     10. Customer blocked from viewing other customers' transactions (`404`)
   - Plus concurrent withdrawal race-condition tests and CSRF enforcement tests.
3. **Backend End-to-End Tests (`backend/tests/e2e/fullFlow.test.ts`)**:
   - Admin onboarding -> card issuance -> customer login -> deposit -> withdrawal -> PIN change -> logout -> re-login.
4. **Frontend Tests (`frontend/tests/`)**:
   - `components.test.tsx`: UI component rendering (`AtmCardPreview`, `BalanceCard`, `TransactionStatusBadge`).
   - `forms.test.tsx`: React Hook Form + Zod validation, demo credential autofill, withdrawal confirmation dialog.
   - `routing.test.tsx`: Unauthenticated redirect and customer-to-admin RBAC route guard.
   - `authStore.test.ts`: Zustand authentication store state transitions.

## 2. Running Tests

```bash
# Run all backend tests (unit + PostgreSQL integration + E2E)
npm run test:backend

# Run only backend unit tests (no DB required)
npm run test --workspace=backend -- tests/unit

# Run all frontend tests
npm run test:frontend

# Run ESLint across both workspaces
npm run lint
```

> [!NOTE]
> Backend integration and E2E tests require a running PostgreSQL instance with `DATABASE_URL` configured in `backend/.env` and migrations applied (`npm run db:migrate`).
