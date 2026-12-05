# Software Requirements Specification (SRS)

## 1. Project Overview

**VaultLine ATM Simulator** is an educational full-stack web application that simulates the end-to-end operations of a modern retail banking ATM network, backed by a REST API, PostgreSQL database, Prisma ORM, and an administrative management console.

> [!IMPORTANT]
> This application is strictly an **educational simulation**. It uses fictional customers, virtual balances, and simulated ATM cards. It does not connect to real payment rails, card networks, or financial institutions.

## 2. Purpose & Scope

- Demonstrate production-grade full-stack engineering practices in React, TypeScript, Express, PostgreSQL, and Prisma.
- Enforce financial integrity using minor-unit integer arithmetic (`BIGINT` cents), atomic database transactions, row-level locking (`SELECT ... FOR UPDATE`), idempotency keys, and double-entry ledger records.
- Provide realistic role-separated interfaces for **Customers** and **Administrators**.

## 3. Stakeholders & User Roles

| Role | Description | Authentication Mechanism |
| --- | --- | --- |
| **Customer** (`CUSTOMER`) | Simulated account holder performing ATM operations | 16-digit simulated card number + 4–6 digit PIN |
| **Administrator** (`ADMIN`) | System operator managing customers, accounts, cards, limits, and audits | Email + password |

## 4. Functional Requirements

### 4.1 Customer Module
- **FR-C01**: Authenticate with simulated 16-digit ATM card number and PIN; reject blocked, expired, or temporarily locked cards.
- **FR-C02**: Display portfolio balance, available active account balance, account status, and masked virtual ATM card preview.
- **FR-C03**: Execute cash withdrawals with quick-amount presets, per-transaction limit checks, daily withdrawal limit checks, and balance sufficiency checks.
- **FR-C04**: Execute cash deposits into active accounts within per-transaction limits.
- **FR-C05**: Transfer funds to another active simulated account using balanced debit/credit ledger entries.
- **FR-C06**: Browse, search, filter, sort, and paginate personal transaction history and inspect individual receipts and ledger entries.
- **FR-C07**: Update personal contact fields (`firstName`, `lastName`, `phoneNumber`) and change ATM PIN securely.
- **FR-C08**: Log out securely, revoking the active server session and clearing auth cookies.

### 4.2 Administrator Module
- **FR-A01**: Authenticate via `/admin/login` using administrator credentials.
- **FR-A02**: View live system metrics (customers, accounts, total simulated liquidity, transactions, daily deposits/withdrawals, 7-day volume chart, recent activity).
- **FR-A03**: Create, search, filter, inspect, suspend, and reactivate simulated customers.
- **FR-A04**: Open new simulated accounts (`CHECKING`/`SAVINGS`) and freeze or reactivate accounts.
- **FR-A05**: Issue new simulated ATM cards with initial PINs and block/unblock existing cards.
- **FR-A06**: Search and filter all system transactions across customers.
- **FR-A07**: Inspect immutable security and administrative audit logs.
- **FR-A08**: Configure transaction limits per account type and view simulated ATM terminals.

## 5. Non-Functional Requirements

- **Security**: Bcrypt hashing for PINs/passwords, HMAC-SHA256 for card lookup and session token hashing, HttpOnly session cookies, double-submit CSRF protection, Helmet headers, rate limiting, and backend RBAC.
- **Reliability & Integrity**: ACID database transactions, row-level `FOR UPDATE` locking to prevent concurrent double-spending, and idempotency keys on financial mutations.
- **Usability & Responsiveness**: Dark-navy fintech UI built with Tailwind CSS 4, responsive across mobile, tablet, laptop, and desktop viewports without horizontal overflow.
- **Maintainability**: Strict TypeScript across frontend and backend, layered backend architecture, and automated unit, integration, E2E, and UI tests.

## 6. Use Cases & Business Rules

1. **BR-01 (No Floating-Point Money)**: All monetary values are stored in PostgreSQL `BIGINT` minor units (cents) and validated as positive integers.
2. **BR-02 (Lockout Policy)**: 5 consecutive failed PIN attempts lock the ATM card for 15 minutes.
3. **BR-03 (Transfer Atomicity)**: A transfer must debit the sender, credit the receiver, and create matching `DEBIT` and `CREDIT` ledger rows inside one database transaction.
4. **BR-04 (Customer Isolation)**: Customers can never view or transact on accounts or transactions owned by other customers.
5. **BR-05 (Same-Account Transfer Guard)**: Transfers where sender and receiver account IDs match are rejected.

## 7. Constraints & Acceptance Criteria

- Local PostgreSQL 18 (or 14+) database named `atm_simulator`.
- All Prisma migrations applied, seed data populated, TypeScript builds clean, and automated tests passing.
