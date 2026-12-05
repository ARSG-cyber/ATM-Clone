import { useCallback, useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, type TableColumn } from '@/components/ui/Table';
import { adminService } from '@/services/adminService';
import { getErrorMessage } from '@/services/api';
import type {
  AccountStatus,
  AccountType,
  AdminAccountItem,
  AdminCustomerItem,
  PaginationMeta,
} from '@/types';
import { formatCurrency, parseDollarsToCents } from '@/utils/format';

export function AccountsPage() {
  const [accounts, setAccounts] = useState<AdminAccountItem[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<AccountStatus | ''>('');
  const [createOpen, setCreateOpen] = useState(false);

  const [newUserId, setNewUserId] = useState('');
  const [newAccountType, setNewAccountType] = useState<AccountType>('CHECKING');
  const [newBalanceDollars, setNewBalanceDollars] = useState('500');
  const [creating, setCreating] = useState(false);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listAccounts({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      });
      setAccounts(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load accounts'));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    let active = true;
    adminService
      .listAccounts({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      })
      .then((res) => {
        if (!active) return;
        setAccounts(res.items);
        setMeta(res.meta);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Failed to load accounts'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search, statusFilter]);

  const openCreateModal = async () => {
    setCreateOpen(true);
    try {
      const res = await adminService.listCustomers({ page: 1, limit: 50 });
      setCustomers(res.items);
      if (res.items[0] && !newUserId) setNewUserId(res.items[0].id);
    } catch {
      // Ignore dropdown preload error
    }
  };

  const handleCreateAccount = async () => {
    if (!newUserId) {
      toast.error('Select a customer');
      return;
    }
    const cents =
      newBalanceDollars.trim() === '' || newBalanceDollars.trim() === '0'
        ? 0
        : parseDollarsToCents(newBalanceDollars);
    if (cents === null) {
      toast.error('Invalid initial balance');
      return;
    }

    setCreating(true);
    try {
      await adminService.createAccount({
        userId: newUserId,
        accountType: newAccountType,
        initialBalanceCents: cents,
      });
      toast.success('Simulated account created');
      setCreateOpen(false);
      void loadAccounts();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create account'));
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (acc: AdminAccountItem, nextStatus: AccountStatus) => {
    try {
      await adminService.updateAccountStatus(acc.id, nextStatus);
      toast.success(`Account ${acc.accountNumber} marked ${nextStatus}`);
      void loadAccounts();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update account status'));
    }
  };

  const columns: TableColumn<AdminAccountItem>[] = [
    {
      key: 'accountNumber',
      header: 'Account',
      render: (a) => (
        <div>
          <p className="font-mono-tabular font-semibold text-[#F8FAFC]">{a.accountNumber}</p>
          <p className="text-xs text-[#94A3B8]">{a.accountType}</p>
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Customer',
      render: (a) => (
        <div>
          <p className="text-sm text-[#F8FAFC]">
            {a.user.firstName} {a.user.lastName}
          </p>
          <p className="text-xs text-[#94A3B8]">{a.user.email}</p>
        </div>
      ),
    },
    {
      key: 'balance',
      header: 'Balance',
      render: (a) => (
        <span className="font-mono-tabular font-semibold text-[#F8FAFC]">
          {formatCurrency(a.currentBalanceCents, a.currency)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (a) => (
        <Badge tone={a.status === 'ACTIVE' ? 'green' : a.status === 'FROZEN' ? 'amber' : 'red'}>
          {a.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (a) => (
        <div className="flex justify-end gap-2">
          {a.status === 'ACTIVE' ? (
            <Button
              size="sm"
              variant="danger"
              onClick={() => void handleStatusChange(a, 'FROZEN')}
            >
              Freeze
            </Button>
          ) : (
            <Button
              size="sm"
              variant="success"
              onClick={() => void handleStatusChange(a, 'ACTIVE')}
            >
              Reactivate
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Accounts Management</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Create simulated accounts, monitor balances, and freeze or reactivate accounts.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => void openCreateModal()}>
          New Account
        </Button>
      </div>

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2">
            <Search className="h-4 w-4 text-[#64748B] mr-2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search account number or customer..."
              className="w-full bg-transparent text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter account status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value as AccountStatus | '');
            }}
            className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2 text-sm text-[#F8FAFC]"
          >
            <option value="" className="bg-[#111C30]">All Statuses</option>
            <option value="ACTIVE" className="bg-[#111C30]">Active</option>
            <option value="FROZEN" className="bg-[#111C30]">Frozen</option>
            <option value="CLOSED" className="bg-[#111C30]">Closed</option>
          </select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadAccounts()} />
        ) : accounts.length === 0 ? (
          <EmptyState title="No accounts found" description="No simulated accounts match your filter." />
        ) : (
          <>
            <Table columns={columns} data={accounts} keyExtractor={(a) => a.id} />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Open New Simulated Account"
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium uppercase tracking-wide text-[#94A3B8]">
              Customer
            </label>
            <select
              value={newUserId}
              onChange={(e) => setNewUserId(e.target.value)}
              className="w-full rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2.5 text-sm text-[#F8FAFC]"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName} ({c.email})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium uppercase tracking-wide text-[#94A3B8]">
              Account Type
            </label>
            <select
              value={newAccountType}
              onChange={(e) => setNewAccountType(e.target.value as AccountType)}
              className="w-full rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2.5 text-sm text-[#F8FAFC]"
            >
              <option value="CHECKING">CHECKING</option>
              <option value="SAVINGS">SAVINGS</option>
            </select>
          </div>
          <Input
            label="Initial Balance ($)"
            value={newBalanceDollars}
            onChange={(e) => setNewBalanceDollars(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button isLoading={creating} onClick={() => void handleCreateAccount()}>
              Create Account
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
