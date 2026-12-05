# Security Architecture & Controls

> [!CAUTION]
> **Educational Simulation Notice**: VaultLine ATM Simulator is designed for educational demonstration and software architecture study. It is **not** PCI-DSS certified and must never process real payment cards, real PINs, or real funds.

## 1. Credential & Card Protection

- **PIN & Password Hashing**: Customer PINs and administrator passwords are hashed using `bcryptjs` (`10` salt rounds). Plain-text PINs and passwords are never stored, returned in API responses, or written to logs.
- **Card Lookup Hashing**: Simulated 16-digit card numbers are normalized and hashed with HMAC-SHA256 using `CARD_HASH_PEPPER` (`card_number_hash`). Only `card_number_last4` is stored for masked display (`•••• •••• •••• 0001`).
- **PIN Brute-Force Defense**:
  - Dedicated rate limiters on `/api/v1/auth/login`, `/api/v1/auth/change-pin`, and `/api/v1/admin/auth/login`.
  - Per-card lockout: **5 consecutive failed PIN attempts** lock the card for **15 minutes** (`locked_until`).

## 2. Session & Cookie Security

- **Opaque Session Tokens**: 256-bit cryptographically random tokens (`crypto.randomBytes(32)`) are issued upon login.
- **Hashed Storage**: Only the HMAC-SHA256 hash (`SESSION_SECRET`) is persisted in PostgreSQL `sessions`.
- **HttpOnly Cookies**: `atm_session` is `HttpOnly`, `SameSite=Lax` (configurable), and `Secure` in production HTTPS environments.
- **CSRF Protection**: Double-submit CSRF protection (`atm_csrf` cookie + `X-CSRF-Token` header verified with `crypto.timingSafeEqual`) protects all cookie-authenticated `POST`, `PUT`, `PATCH`, and `DELETE` requests.

## 3. Authorization & Tenant Isolation

- **Role-Based Access Control (RBAC)**: `requireRole('CUSTOMER')` and `requireRole('ADMIN')` enforce strict separation on the backend. Customers attempting to access `/api/v1/admin/*` receive `403 Forbidden`.
- **Ownership Verification**: Account balance inquiries, withdrawals, deposits, transfers, and transaction detail lookups derive ownership from `req.authUser.id` and verify record ownership in PostgreSQL queries.

## 4. Financial Transaction Integrity

- **Integer Minor Units**: Monetary values are stored as `BIGINT` cents; floating-point arithmetic is never used.
- **Row-Level Locking**: Withdrawals, deposits, and transfers run inside `prisma.$transaction` with `SELECT ... FOR UPDATE` (ordered by UUID for transfers to prevent deadlocks).
- **Idempotency Keys**: Financial endpoints accept `idempotencyKey` (body or `Idempotency-Key` header) backed by a unique database constraint to prevent duplicate processing on retries.
- **Double-Entry Ledger**: Transfers always emit balanced `DEBIT` and `CREDIT` rows in `ledger_entries` within the same atomic transaction.

## 5. HTTP Hardening & Safe Logging

- **Helmet** sets secure HTTP headers.
- **CORS** restricts origins to `FRONTEND_URL` with `credentials: true`.
- **Pino Redaction** strips cookies, authorization headers, `pin`, `currentPin`, `newPin`, `password`, and `cardNumber` from logs.
- **Environment Hygiene**: `.env` files are excluded via `.gitignore`.
