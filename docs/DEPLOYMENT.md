# Setup & Deployment Guide

## 1. Local Development Setup

### Prerequisites
- Node.js 20+ (tested on v24.12.0)
- npm 10+ (tested on v11.18.0)
- PostgreSQL 14+ (local service running on port `5432`)

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Configure Environment Files
1. Copy `backend/.env.example` to `backend/.env` (or edit the existing `backend/.env`).
2. Set `DATABASE_URL` with your local PostgreSQL credentials:
   ```env
   DATABASE_URL="postgresql://postgres:<YOUR_LOCAL_PASSWORD>@localhost:5432/atm_simulator?schema=public"
   ```
3. Ensure strong random secrets are set for `SESSION_SECRET`, `COOKIE_SECRET`, and `CARD_HASH_PEPPER`.
4. Ensure `frontend/.env` contains:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api/v1
   ```

### Step 3: Create Database & Run Migrations + Seed
```sql
CREATE DATABASE atm_simulator;
```
Then run:
```bash
npm run db:migrate
npm run db:seed
```

### Step 4: Start Development Servers
```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Frontend SPA (http://localhost:5173)
npm run dev:frontend
```

## 2. Production Build & Deployment Considerations

### Build Artifacts
```bash
npm run build:backend
npm run build:frontend
```
- Backend compiles TypeScript to `backend/dist/`. Run with `node backend/dist/src/server.js` (or `npm run start --workspace=backend`).
- Frontend bundles static assets to `frontend/dist/`.

### Production Checklist
1. Set `NODE_ENV=production`, `COOKIE_SECURE=true`, and HTTPS origins in `FRONTEND_URL` and `API_BASE_URL`.
2. Use `npm run db:migrate:deploy --workspace=backend` in CI/CD instead of `prisma migrate dev`.
3. Provision managed PostgreSQL with automated backups and TLS (`sslmode=require`).
4. Rotate `SESSION_SECRET`, `COOKIE_SECRET`, and `CARD_HASH_PEPPER` securely via your secret manager.
