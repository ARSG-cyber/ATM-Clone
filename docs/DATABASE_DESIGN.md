# Database Design — PostgreSQL & Prisma

## 1. Overview

The `atm_simulator` PostgreSQL database uses UUID primary keys, `TIMESTAMPTZ` UTC timestamps, normalized foreign-key relationships, and `BIGINT` minor currency units (cents) to avoid floating-point rounding errors.

## 2. Entity Relationship Summary

- `users` 1:N `accounts`
- `users` 1:N `sessions`
- `users` 1:N `audit_logs`
- `accounts` 1:N `atm_cards`
- `accounts` 1:N `transactions`
- `accounts` 1:N `ledger_entries`
- `accounts` 1:N `transfers` (as `sender_account_id` and `receiver_account_id`)
- `transactions` 1:N `ledger_entries`
- `transactions` 1:1 `transfers`
- `atm_terminals` 1:N `transactions`

## 3. Tables

### `users`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | PK, default `uuid()` | User identifier |
| `first_name` | `VARCHAR(100)` | NOT NULL | |
| `last_name` | `VARCHAR(100)` | NOT NULL | |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL | Login email for admins / contact for customers |
| `phone_number` | `VARCHAR(30)` | UNIQUE, NULLABLE | Optional phone |
| `password_hash` | `VARCHAR(255)` | NULLABLE | Bcrypt hash (required for `ADMIN`) |
| `role` | `UserRole` | NOT NULL, default `CUSTOMER` | `CUSTOMER` \| `ADMIN` |
| `status` | `UserStatus` | NOT NULL, default `ACTIVE` | `ACTIVE` \| `SUSPENDED` \| `DISABLED` |
| `created_at` | `TIMESTAMPTZ(6)` | NOT NULL | |
| `updated_at` | `TIMESTAMPTZ(6)` | NOT NULL | |

### `accounts`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | PK | |
| `user_id` | `UUID` | FK -> `users.id` (`RESTRICT`) | Account owner |
| `account_number` | `VARCHAR(32)` | UNIQUE, NOT NULL | 12-digit simulated account number |
| `account_type` | `AccountType` | NOT NULL | `SAVINGS` \| `CHECKING` |
| `currency` | `VARCHAR(3)` | NOT NULL, default `USD` | ISO 4217 code |
| `current_balance` | `BIGINT` | NOT NULL, `CHECK (current_balance >= 0)` | Balance in minor units (cents) |
| `status` | `AccountStatus` | NOT NULL, default `ACTIVE` | `ACTIVE` \| `FROZEN` \| `CLOSED` |
| `created_at` / `updated_at` | `TIMESTAMPTZ(6)` | NOT NULL | |

### `atm_cards`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | PK | |
| `account_id` | `UUID` | FK -> `accounts.id` (`RESTRICT`) | Linked bank account |
| `card_number_hash` | `VARCHAR(128)` | UNIQUE, NOT NULL | HMAC-SHA256 lookup hash |
| `card_number_last4` | `CHAR(4)` | NOT NULL | Display-safe last 4 digits |
| `pin_hash` | `VARCHAR(255)` | NOT NULL | Bcrypt PIN hash |
| `expiry_month` | `SMALLINT` | NOT NULL, `CHECK (1..12)` | |
| `expiry_year` | `SMALLINT` | NOT NULL | |
| `status` | `CardStatus` | NOT NULL, default `ACTIVE` | `ACTIVE` \| `BLOCKED` \| `EXPIRED` |
| `failed_pin_attempts` | `SMALLINT` | NOT NULL, default `0` | Consecutive failed logins |
| `locked_until` | `TIMESTAMPTZ(6)` | NULLABLE | Temporary lockout expiration |
| `created_at` / `updated_at` | `TIMESTAMPTZ(6)` | NOT NULL | |

### `sessions`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | PK | |
| `user_id` | `UUID` | FK -> `users.id` (`CASCADE`) | |
| `token_hash` | `VARCHAR(128)` | UNIQUE, NOT NULL | HMAC-SHA256 session hash |
| `expires_at` | `TIMESTAMPTZ(6)` | NOT NULL | |
| `revoked_at` | `TIMESTAMPTZ(6)` | NULLABLE | |
| `created_at` | `TIMESTAMPTZ(6)` | NOT NULL | |

### `transactions`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | PK | |
| `reference_number` | `VARCHAR(40)` | UNIQUE, NOT NULL | Human-readable reference |
| `account_id` | `UUID` | FK -> `accounts.id` (`RESTRICT`) | Primary account |
| `transaction_type` | `TransactionType` | NOT NULL | `DEPOSIT` \| `WITHDRAWAL` \| `TRANSFER` \| `REVERSAL` |
| `amount` | `BIGINT` | NOT NULL, `CHECK (amount > 0)` | Amount in cents |
| `currency` | `VARCHAR(3)` | NOT NULL, default `USD` | |
| `status` | `TransactionStatus` | NOT NULL | `PENDING` \| `COMPLETED` \| `FAILED` \| `REVERSED` |
| `description` | `VARCHAR(255)` | NULLABLE | |
| `idempotency_key` | `VARCHAR(128)` | UNIQUE, NULLABLE | Duplicate-submission guard |
| `terminal_id` | `UUID` | FK -> `atm_terminals.id` (`SET NULL`), NULLABLE | Simulated ATM terminal |
| `created_at` / `updated_at` | `TIMESTAMPTZ(6)` | NOT NULL | |

### `ledger_entries`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | PK | |
| `transaction_id` | `UUID` | FK -> `transactions.id` (`RESTRICT`) | |
| `account_id` | `UUID` | FK -> `accounts.id` (`RESTRICT`) | |
| `entry_type` | `LedgerEntryType` | NOT NULL | `DEBIT` \| `CREDIT` |
| `amount` | `BIGINT` | NOT NULL, `CHECK (amount > 0)` | Amount in cents |
| `created_at` | `TIMESTAMPTZ(6)` | NOT NULL | |

### `transfers`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | PK | |
| `transaction_id` | `UUID` | UNIQUE, FK -> `transactions.id` (`RESTRICT`) | |
| `sender_account_id` | `UUID` | FK -> `accounts.id` (`RESTRICT`) | |
| `receiver_account_id` | `UUID` | FK -> `accounts.id` (`RESTRICT`) | Must differ from sender |
| `amount` | `BIGINT` | NOT NULL, `CHECK (amount > 0)` | |
| `description` | `VARCHAR(255)` | NULLABLE | |
| `created_at` | `TIMESTAMPTZ(6)` | NOT NULL | |

### `audit_logs`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `UUID` | PK | |
| `user_id` | `UUID` | FK -> `users.id` (`SET NULL`), NULLABLE | Actor |
| `action` | `VARCHAR(100)` | NOT NULL | Event name |
| `entity_type` | `VARCHAR(60)` | NOT NULL | Target entity |
| `entity_id` | `VARCHAR(64)` | NULLABLE | Target record ID |
| `ip_address` | `VARCHAR(64)` | NULLABLE | |
| `user_agent` | `VARCHAR(512)` | NULLABLE | |
| `metadata` | `JSONB` | NULLABLE | Non-sensitive event metadata |
| `created_at` | `TIMESTAMPTZ(6)` | NOT NULL | |

### `atm_terminals`
Stores simulated physical ATM machine metadata (`terminal_code`, `name`, `location`, `status`).

### `transaction_limits`
Stores configurable limits per `account_type` (`max_withdrawal_per_transaction`, `max_daily_withdrawal`, `max_daily_transfer`, `max_deposit_per_transaction`).

## 4. Transaction & Ledger Integrity

- Every balance mutation runs inside `prisma.$transaction`.
- Accounts are locked in deterministic UUID order using `SELECT ... FOR UPDATE` to prevent race conditions and deadlocks.
- Every deposit records a `CREDIT` ledger entry; every withdrawal records a `DEBIT` ledger entry; every transfer records balanced `DEBIT` (sender) + `CREDIT` (receiver) ledger entries.
