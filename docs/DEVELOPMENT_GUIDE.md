# Development Guide

## 1. Workspace Structure

```text
ATM-Simulator/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed/seed.ts
│   ├── src/
│   │   ├── config/          # env, prisma client, pino logger
│   │   ├── constants/       # auth, pagination, currency constants
│   │   ├── controllers/     # thin HTTP handlers
│   │   ├── errors/          # typed AppError hierarchy
│   │   ├── jobs/            # expired session cleanup
│   │   ├── middleware/      # auth, csrf, rateLimit, validate, errorHandler
│   │   ├── repositories/    # Prisma data-access modules
│   │   ├── routes/          # /api/v1 Express routers
│   │   ├── services/        # business logic & ACID transactions
│   │   ├── types/           # Express request augmentation
│   │   ├── utils/           # crypto, money (BigInt), response envelope
│   │   ├── validators/      # Zod schemas
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── components/      # ui/, shared/, atm/
│   │   ├── constants/
│   │   ├── layouts/         # AuthLayout, CustomerLayout, AdminLayout
│   │   ├── pages/           # auth/, atm/, admin/
│   │   ├── routes/          # AppRouter, ProtectedRoute
│   │   ├── services/        # Axios API client & endpoint services
│   │   ├── store/           # Zustand authStore
│   │   ├── types/
│   │   └── utils/
│   └── tests/
└── docs/
```

## 2. Root npm Scripts

| Script | Description |
| --- | --- |
| `npm run dev:frontend` | Start Vite frontend dev server (`:5173`) |
| `npm run dev:backend` | Start Express backend with `tsx watch` (`:5000`) |
| `npm run build:frontend` | Type-check and build frontend bundle |
| `npm run build:backend` | Compile backend TypeScript to `backend/dist` |
| `npm run test:frontend` | Run Vitest frontend component/form/route/store tests |
| `npm run test:backend` | Run Vitest backend unit, integration, and E2E tests |
| `npm run lint` | Run ESLint on both frontend and backend |
| `npm run db:migrate` | Run Prisma schema migrations |
| `npm run db:seed` | Populate fictional demo customers, accounts, cards, and transactions |
| `npm run db:studio` | Launch Prisma Studio |

## 3. Coding Conventions

- Keep controllers thin and place all business rules and database transactions inside `backend/src/services/`.
- Never use floating-point arithmetic (`number` dollars) for backend calculations; always pass integer minor units (`amountCents`) and store `BigInt`.
- Never log secrets (`pin`, `password`, `token`, `DATABASE_URL`) or expose `pinHash` / `cardNumberHash` in API DTOs.
- Always use the centralized Axios client (`frontend/src/services/api.ts`) so CSRF headers and error normalization apply uniformly.
