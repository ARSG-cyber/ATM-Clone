import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, type TableColumn } from '@/components/ui/Table';
import { adminService } from '@/services/adminService';
import { getErrorMessage } from '@/services/api';
import type { AdminAccountItem, AtmCard, CardStatus, PaginationMeta } from '@/types';

export function CardsManagementPage() {
  const [cards, setCards] = useState<AtmCard[]>([]);
  const [accounts, setAccounts] = useState<AdminAccountItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CardStatus | ''>('');
  const [issueOpen, setIssueOpen] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [pin, setPin] = useState('');
  const [issuing, setIssuing] = useState(false);
  const [issuedCardNumber, setIssuedCardNumber] = useState<string | null>(null);

  const loadCards = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listCards({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      });
      setCards(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load ATM cards'));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    let active = true;
    adminService
      .listCards({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      })
      .then((res) => {
        if (!active) return;
        setCards(res.items);
        setMeta(res.meta);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Failed to load ATM cards'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search, statusFilter]);

  const openIssueModal = async () => {
    setIssuedCardNumber(null);
    setPin('');
    setIssueOpen(true);
    try {
      const res = await adminService.listAccounts({ page: 1, limit: 50, status: 'ACTIVE' });
      setAccounts(res.items);
      if (res.items[0]) setSelectedAccountId(res.items[0].id);
    } catch {
      // Ignore preload error
    }
  };

  const handleIssueCard = async () => {
    if (!selectedAccountId || !/^\d{4,6}$/.test(pin)) {
      toast.error('Select an active account and enter a 4-6 digit PIN');
      return;
    }
    setIssuing(true);
    try {
      const created = await adminService.issueCard({
        accountId: selectedAccountId,
        pin,
        expiryYears: 4,
      });
      setIssuedCardNumber(created.issuedCardNumber);
      toast.success('Simulated ATM card issued');
      void loadCards();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to issue ATM card'));
    } finally {
      setIssuing(false);
    }
  };

  const handleToggleCard = async (card: AtmCard) => {
    const nextStatus: CardStatus = card.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE';
    try {
      await adminService.updateCardStatus(card.id, nextStatus);
      toast.success(`Card ending in ${card.cardNumberLast4} marked ${nextStatus}`);
      void loadCards();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update card status'));
    }
  };

  const columns: TableColumn<AtmCard>[] = [
    {
      key: 'card',
      header: 'Masked Card',
      render: (c) => (
        <span className="inline-flex items-center gap-2 font-mono-tabular font-semibold text-[#F8FAFC]">
          <CreditCard className="h-4 w-4 text-[#38BDF8]" />
          {c.maskedNumber}
        </span>
      ),
    },
    {
      key: 'holder',
      header: 'Customer / Account',
      render: (c) => (
        <div>
          <p className="text-sm text-[#F8FAFC]">
            {c.account?.user
              ? `${c.account.user.firstName} ${c.account.user.lastName}`
              : '—'}
          </p>
          <p className="font-mono-tabular text-xs text-[#94A3B8]">
            {c.account?.accountNumber} · {c.account?.accountType}
          </p>
        </div>
      ),
    },
    {
      key: 'expiry',
      header: 'Expiry',
      render: (c) => (
        <span className="font-mono-tabular text-xs text-[#94A3B8]">
          {String(c.expiryMonth).padStart(2, '0')}/{c.expiryYear}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => (
        <Badge tone={c.status === 'ACTIVE' ? 'green' : c.status === 'BLOCKED' ? 'red' : 'amber'}>
          {c.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (c) => (
        <Button
          size="sm"
          variant={c.status === 'ACTIVE' ? 'danger' : 'success'}
          onClick={() => void handleToggleCard(c)}
        >
          {c.status === 'ACTIVE' ? 'Block Card' : 'Unblock Card'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">ATM Cards Management</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Issue simulated debit cards and block or unblock cards instantly.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => void openIssueModal()}>
          Issue Simulated Card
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
              placeholder="Last 4 digits, account number, or customer..."
              className="w-full bg-transparent text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter card status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value as CardStatus | '');
            }}
            className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2 text-sm text-[#F8FAFC]"
          >
            <option value="" className="bg-[#111C30]">All Statuses</option>
            <option value="ACTIVE" className="bg-[#111C30]">Active</option>
            <option value="BLOCKED" className="bg-[#111C30]">Blocked</option>
            <option value="EXPIRED" className="bg-[#111C30]">Expired</option>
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
          <ErrorState message={error} onRetry={() => void loadCards()} />
        ) : cards.length === 0 ? (
          <EmptyState title="No cards found" description="No ATM cards match your filters." />
        ) : (
          <>
            <Table columns={columns} data={cards} keyExtractor={(c) => c.id} />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Modal
        open={issueOpen}
        onClose={() => setIssueOpen(false)}
        title="Issue Simulated ATM Card"
        description="Generates a simulated 16-digit card number and hashes the initial PIN."
      >
        {issuedCardNumber ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#10B981]">
                Card Issued — Copy Simulated Card Number Now
              </p>
              <p className="font-mono-tabular text-lg font-bold text-[#F8FAFC]">
                {issuedCardNumber.replace(/(.{4})/g, '$1 ').trim()}
              </p>
              <p className="text-xs text-[#94A3B8]">
                For security, the full card number is only displayed once upon issuance.
              </p>
            </div>
            <Button fullWidth onClick={() => setIssueOpen(false)}>
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium uppercase tracking-wide text-[#94A3B8]">
                Target Active Account
              </label>
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="w-full rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2.5 text-sm text-[#F8FAFC]"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.user.firstName} {a.user.lastName} — {a.accountNumber} ({a.accountType})
                  </option>
                ))}
              </select>
            </div>
            <PasswordInput
              label="Initial PIN (4-6 digits)"
              placeholder="1234"
              maxLength={6}
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setIssueOpen(false)}>
                Cancel
              </Button>
              <Button isLoading={issuing} onClick={() => void handleIssueCard()}>
                Issue Card
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
