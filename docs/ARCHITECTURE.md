# System Architecture

## 1. High-Level Overview

VaultLine ATM Simulator is organized as an npm workspace monorepo with a decoupled React SPA frontend and an Express/TypeScript REST API backed by PostgreSQL via Prisma ORM.

## 2. Frontend Architecture (`frontend/src`)

- **React 19 + TypeScript 6 + Vite 8 + Tailwind CSS 4**: Modern component-driven SPA with dark-navy fintech design tokens.
- **Routing (`routes/AppRouter.tsx`, `routes/ProtectedRoute.tsx`)**: React Router 7 with role-guarded route trees for `/dashboard` (`CUSTOMER`) and `/admin/*` (`ADMIN`).
- **State Management (`store/authStore.ts`)**: Zustand 5 manages session hydration, authenticated user metadata, and active account selection. Financial truth always comes from backend APIs.
- **HTTP Client (`services/api.ts`)**: Centralized Axios instance configured with `withCredentials: true`, automatic `X-CSRF-Token` injection on mutating requests, and normalized error handling (`ApiClientError`).
- **Forms & Validation**: React Hook Form + Zod schemas for instant client-side feedback paired with authoritative backend validation.

## 3. Backend Architecture (`backend/src`)

Every HTTP request flows through a strict layered pipeline:

```text
HTTP Request
  -> Helmet / CORS / Cookie Parser / Rate Limiter
  -> CSRF Middleware (for cookie-authenticated mutations)
  -> Route Definition (routes/*.ts)
  -> Authentication & Role Middleware (middleware/auth.ts)
  -> Zod Request Validation (middleware/validate.ts)
  -> Controller (controllers/*.ts)
  -> Service / Business Logic (services/*.ts)
  -> Repository / Data Access (repositories/*.ts)
  -> Prisma ORM -> PostgreSQL
```

### Layer Responsibilities
- **Controllers**: Parse validated inputs, invoke services, manage HttpOnly cookies, and send standardized JSON envelopes (`{ success, message, data, meta }`).
- **Services**: Enforce business rules, PIN lockouts, transaction limits, `SELECT ... FOR UPDATE` row locking, idempotency checks, ledger entry balancing, and audit logging.
- **Repositories**: Encapsulate Prisma queries and keep SQL/ORM details out of services and controllers.
- **Errors (`errors/AppError.ts`) & `errorHandler.ts`**: Map domain, validation, and Prisma errors (`P2002`, `P2025`) to safe HTTP responses without leaking stack traces or secrets.

## 4. Authentication & Session Architecture

1. Customer submits card number + PIN (`POST /api/v1/auth/login`) or Admin submits email + password (`POST /api/v1/admin/auth/login`).
2. Backend hashes the opaque 256-bit session token with HMAC-SHA256 (`SESSION_SECRET`) and stores only the hash in the `sessions` table.
3. The raw token is transmitted via an `HttpOnly`, `SameSite` cookie (`atm_session`).
4. A companion readable `atm_csrf` cookie is issued for double-submit CSRF protection (`X-CSRF-Token` header).
5. Expired or revoked sessions are rejected in `requireAuth` and periodically purged by `jobs/sessionCleanup.ts`.

## 5. Technology Choices

- **PostgreSQL + Prisma**: Strong ACID guarantees, `BIGINT` precision, relational integrity, and typed schema migrations.
- **Express + Zod**: Lightweight, predictable middleware composition with strict runtime validation.
- **bcryptjs**: Cross-platform password and PIN hashing without native C++ build dependencies.
- **Pino**: High-performance structured JSON logging with field-level secret redaction.
