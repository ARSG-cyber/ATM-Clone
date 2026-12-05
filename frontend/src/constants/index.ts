export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const QUICK_CASH_AMOUNTS_CENTS = [2000, 5000, 10000, 20000, 50000] as const;

export const ATM_TERMINALS = [
  { code: 'ATM-NYC-001', label: 'ATM-NYC-001 · Midtown Main Lobby' },
  { code: 'ATM-SFO-002', label: 'ATM-SFO-002 · Market Street Express' },
] as const;

export const CUSTOMER_NAV_ITEMS = [
  { label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
  { label: 'ATM Operations', path: '/atm', icon: 'Cpu' },
  { label: 'Withdraw', path: '/withdraw', icon: 'ArrowUpFromLine' },
  { label: 'Deposit', path: '/deposit', icon: 'ArrowDownToLine' },
  { label: 'Transfer', path: '/transfer', icon: 'ArrowLeftRight' },
  { label: 'Transactions', path: '/transactions', icon: 'ReceiptText' },
  { label: 'My Cards', path: '/cards', icon: 'CreditCard' },
  { label: 'Account Settings', path: '/profile', icon: 'Settings' },
  { label: 'Support', path: '/support', icon: 'LifeBuoy' },
] as const;

export const ADMIN_NAV_ITEMS = [
  { label: 'Overview', path: '/admin/dashboard', icon: 'LayoutDashboard' },
  { label: 'Customers', path: '/admin/customers', icon: 'Users' },
  { label: 'Accounts', path: '/admin/accounts', icon: 'Landmark' },
  { label: 'ATM Cards', path: '/admin/cards', icon: 'CreditCard' },
  { label: 'Transactions', path: '/admin/transactions', icon: 'ReceiptText' },
  { label: 'Audit Logs', path: '/admin/audit-logs', icon: 'ShieldAlert' },
  { label: 'System Settings', path: '/admin/settings', icon: 'SlidersHorizontal' },
] as const;
