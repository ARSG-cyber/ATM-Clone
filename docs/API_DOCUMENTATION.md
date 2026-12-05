# REST API Documentation (`/api/v1`)

Base URL: `http://localhost:5000/api/v1`

## Response Format

### Success Envelope
```json
{
  "success": true,
  "message": "Operation completed",
  "data": {},
  "meta": { "page": 1, "limit": 10, "total": 25, "totalPages": 3 }
}
```

### Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_BALANCE",
    "message": "Insufficient account balance"
  }
}
```

> [!NOTE]
> Cookie-authenticated mutating requests (`POST`, `PATCH`, `PUT`, `DELETE`) require the `X-CSRF-Token` header matching the `atm_csrf` cookie.

---

## 1. Health Check

### `GET /api/v1/health`
- **Auth**: None
- **200 OK**: `{ "service": "atm-simulator-api", "timestamp": "..." }`

---

## 2. Authentication

### `POST /api/v1/auth/login`
- **Auth**: None (rate-limited)
- **Body**: `{ "cardNumber": "4532890010010001", "pin": "1234" }`
- **200 OK**: Sets `atm_session` (HttpOnly) and `atm_csrf` cookies; returns `{ user, accounts, activeCard, csrfToken }`.
- **Errors**: `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `403 CARD_BLOCKED | CARD_EXPIRED | ACCOUNT_INACTIVE | USER_INACTIVE`, `429 CARD_LOCKED | RATE_LIMIT_EXCEEDED`.

### `POST /api/v1/auth/logout`
- **Auth**: Authenticated (`CUSTOMER` or `ADMIN`)
- **200 OK**: Revokes DB session and clears auth cookies.

### `GET /api/v1/auth/me`
- **Auth**: Authenticated (`CUSTOMER` or `ADMIN`)
- **200 OK**: `{ user, accounts, csrfToken }`.

### `POST /api/v1/auth/change-pin`
- **Auth**: `CUSTOMER`
- **Body**: `{ "currentPin": "1234", "newPin": "4321" }`
- **200 OK**: `{ cardId, cardNumberLast4, updated: true }`
- **Errors**: `400 VALIDATION_ERROR`, `401 INVALID_PIN`, `404 NOT_FOUND`.

---

## 3. Customer Accounts

### `GET /api/v1/accounts/me`
- **Auth**: `CUSTOMER`
- **200 OK**: Array of owned accounts with limits and masked cards.

### `GET /api/v1/accounts/me/balance?accountId=<uuid>`
- **Auth**: `CUSTOMER`
- **200 OK**: `{ accountId, accountNumber, accountType, currency, currentBalanceCents, availableBalanceCents, totalBalanceCents, status }`.

### `GET /api/v1/accounts/me/cards`
- **Auth**: `CUSTOMER`
- **200 OK**: Array of masked ATM cards linked to the customer's accounts.

---

## 4. ATM Operations

### `POST /api/v1/atm/withdraw`
- **Auth**: `CUSTOMER`
- **Body**: `{ "accountId?": "uuid", "amountCents": 10000, "terminalCode?": "ATM-NYC-001", "idempotencyKey?": "string", "description?": "string" }`
- **201 Created** (or `200 OK` on idempotent replay): `{ transaction, updatedBalanceCents, idempotentReplay }`.
- **Errors**: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `422 INSUFFICIENT_BALANCE | LIMIT_EXCEEDED | DAILY_LIMIT_EXCEEDED | ACCOUNT_NOT_ACTIVE`.

### `POST /api/v1/atm/deposit`
- **Auth**: `CUSTOMER`
- **Body**: `{ "accountId?": "uuid", "amountCents": 25000, "terminalCode?": "ATM-NYC-001", "idempotencyKey?": "string", "description?": "string" }`
- **201 Created** (or `200 OK` on idempotent replay): `{ transaction, updatedBalanceCents, idempotentReplay }`.

### `POST /api/v1/atm/transfer`
- **Auth**: `CUSTOMER`
- **Body**: `{ "senderAccountId?": "uuid", "receiverAccountNumber": "401000002001", "amountCents": 15000, "idempotencyKey?": "string", "description?": "string" }`
- **201 Created** (or `200 OK` on idempotent replay): `{ transaction, updatedBalanceCents, idempotentReplay }`.
- **Errors**: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 RECEIVER_NOT_FOUND`, `422 INSUFFICIENT_BALANCE | RECEIVER_NOT_ACTIVE | DAILY_LIMIT_EXCEEDED`.

### `GET /api/v1/atm/transactions`
- **Auth**: `CUSTOMER`
- **Query**: `page`, `limit`, `type`, `status`, `startDate`, `endDate`, `sortBy`, `sortOrder`, `search`
- **200 OK**: Paginated list of transactions belonging to the authenticated customer.

### `GET /api/v1/atm/transactions/:id`
- **Auth**: `CUSTOMER`
- **200 OK**: Full transaction details, terminal info, transfer party info, and `ledgerEntries`.
- **404 NOT_FOUND**: Returned if transaction does not exist or belongs to another customer.

---

## 5. Customer Profile

### `GET /api/v1/customers/me`
- **Auth**: `CUSTOMER`
- **200 OK**: Authenticated customer profile.

### `PATCH /api/v1/customers/me`
- **Auth**: `CUSTOMER`
- **Body**: `{ "firstName?": "string", "lastName?": "string", "phoneNumber?": "string|null" }`
- **200 OK**: Updated customer profile.

---

## 6. Administration

### `POST /api/v1/admin/auth/login`
- **Auth**: None (rate-limited)
- **Body**: `{ "email": "admin@atmsim.local", "password": "..." }`
- **200 OK**: `{ user, csrfToken }` + sets `atm_session` & `atm_csrf` cookies.

All endpoints below require `ADMIN` role (`403 FORBIDDEN` for customers):

- `GET /api/v1/admin/dashboard` — System KPIs, 7-day volume chart, recent transactions & audit events.
- `GET /api/v1/admin/customers` — Paginated customer search (`page`, `limit`, `search`, `status`).
- `GET /api/v1/admin/customers/:id` — Detailed customer profile, accounts, and masked cards.
- `POST /api/v1/admin/customers` — Create customer + initial account (`firstName`, `lastName`, `email`, `phoneNumber?`, `initialAccountType`, `initialDepositCents`).
- `PATCH /api/v1/admin/customers/:id` — Update customer info or status (`ACTIVE`, `SUSPENDED`, `DISABLED`).
- `GET /api/v1/admin/accounts` — Paginated account list (`search`, `status`, `accountType`).
- `POST /api/v1/admin/accounts` — Open new account for an existing customer.
- `PATCH /api/v1/admin/accounts/:id/status` — Freeze, close, or reactivate an account.
- `GET /api/v1/admin/cards` — Paginated masked card list (`status`, `search`).
- `POST /api/v1/admin/cards` — Issue a new simulated ATM card (`accountId`, `pin`, `expiryYears`).
- `PATCH /api/v1/admin/cards/:id/status` — Block, unblock (`ACTIVE`), or expire a card.
- `GET /api/v1/admin/transactions` — System-wide paginated transactions with filters.
- `GET /api/v1/admin/audit-logs` — Paginated security & administrative audit log events.
- `GET /api/v1/admin/settings` — Transaction limits and simulated ATM terminals.
- `PATCH /api/v1/admin/settings/limits/:accountType` — Update limits for `CHECKING` or `SAVINGS`.
