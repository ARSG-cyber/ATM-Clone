import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { TransactionTable } from '@/components/atm/TransactionTable';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { adminService } from '@/services/adminService';
import { getErrorMessage } from '@/services/api';
import type {
  PaginationMeta,
  TransactionRecord,
  TransactionStatus,
  TransactionType,
} from '@/types';

export function TransactionsManagementPage() {
  const [searchParams] = useSearchParams();
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [type, setType] = useState<TransactionType | ''>('');
  const [status, setStatus] = useState<TransactionStatus | ''>('');

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listTransactions({
        page,
        limit: 15,
        search: search.trim() || undefined,
        type: type || undefined,
        status: status || undefined,
      });
      setTransactions(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load transactions'));
    } finally {
      setLoading(false);
    }
  }, [page, search, type, status]);

  useEffect(() => {
    let active = true;
    adminService
      .listTransactions({
        page,
        limit: 15,
        search: search.trim() || undefined,
        type: type || undefined,
        status: status || undefined,
      })
      .then((res) => {
        if (!active) return;
        setTransactions(res.items);
        setMeta(res.meta);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Failed to load transactions'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search, type, status]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">All Transactions</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Monitor system-wide ATM deposits, withdrawals, and transfers across all customers.
        </p>
      </div>

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex items-center rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2">
            <Search className="h-4 w-4 text-[#64748B] mr-2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Reference, customer name, or account..."
              className="w-full bg-transparent text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by type"
            value={type}
            onChange={(e) => {
              setPage(1);
              setType(e.target.value as TransactionType | '');
            }}
            className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2 text-sm text-[#F8FAFC]"
          >
            <option value="" className="bg-[#111C30]">All Types</option>
            <option value="DEPOSIT" className="bg-[#111C30]">Deposit</option>
            <option value="WITHDRAWAL" className="bg-[#111C30]">Withdrawal</option>
            <option value="TRANSFER" className="bg-[#111C30]">Transfer</option>
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value as TransactionStatus | '');
            }}
            className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2 text-sm text-[#F8FAFC]"
          >
            <option value="" className="bg-[#111C30]">All Statuses</option>
            <option value="COMPLETED" className="bg-[#111C30]">Completed</option>
            <option value="PENDING" className="bg-[#111C30]">Pending</option>
            <option value="FAILED" className="bg-[#111C30]">Failed</option>
            <option value="REVERSED" className="bg-[#111C30]">Reversed</option>
          </select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadTransactions()} />
        ) : transactions.length === 0 ? (
          <EmptyState title="No transactions found" description="No records match your filters." />
        ) : (
          <>
            <TransactionTable transactions={transactions} showCustomer />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
