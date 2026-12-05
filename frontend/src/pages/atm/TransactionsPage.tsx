import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Filter, Search } from 'lucide-react';
import { TransactionTable } from '@/components/atm/TransactionTable';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { getErrorMessage } from '@/services/api';
import { atmService } from '@/services/atmService';
import type {
  PaginationMeta,
  TransactionRecord,
  TransactionStatus,
  TransactionType,
} from '@/types';

export function TransactionsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(initialSearch);
  const [type, setType] = useState<TransactionType | ''>('');
  const [status, setStatus] = useState<TransactionStatus | ''>('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await atmService.listTransactions({
        page,
        limit: 10,
        search: search.trim() || undefined,
        type: type || undefined,
        status: status || undefined,
        sortBy: 'createdAt',
        sortOrder,
      });
      setTransactions(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch transaction history'));
    } finally {
      setLoading(false);
    }
  }, [page, search, type, status, sortOrder]);

  useEffect(() => {
    let active = true;
    atmService
      .listTransactions({
        page,
        limit: 10,
        search: search.trim() || undefined,
        type: type || undefined,
        status: status || undefined,
        sortBy: 'createdAt',
        sortOrder,
      })
      .then((res) => {
        if (!active) return;
        setTransactions(res.items);
        setMeta(res.meta);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to fetch transaction history'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search, type, status, sortOrder]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Transaction History</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Filter, search, and inspect detailed ledger receipts for your simulated operations.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="flex items-center rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2">
            <Search className="h-4 w-4 text-[#64748B] mr-2 shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Reference or description..."
              className="w-full bg-transparent text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
            />
          </div>

          <div className="flex items-center rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2">
            <Filter className="h-4 w-4 text-[#64748B] mr-2 shrink-0" />
            <select
              aria-label="Filter by transaction type"
              value={type}
              onChange={(e) => {
                setPage(1);
                setType(e.target.value as TransactionType | '');
              }}
              className="w-full bg-transparent text-sm text-[#F8FAFC] focus:outline-none"
            >
              <option value="" className="bg-[#111C30]">All Types</option>
              <option value="DEPOSIT" className="bg-[#111C30]">Deposit</option>
              <option value="WITHDRAWAL" className="bg-[#111C30]">Withdrawal</option>
              <option value="TRANSFER" className="bg-[#111C30]">Transfer</option>
              <option value="REVERSAL" className="bg-[#111C30]">Reversal</option>
            </select>
          </div>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value as TransactionStatus | '');
            }}
            className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
          >
            <option value="" className="bg-[#111C30]">All Statuses</option>
            <option value="COMPLETED" className="bg-[#111C30]">Completed</option>
            <option value="PENDING" className="bg-[#111C30]">Pending</option>
            <option value="FAILED" className="bg-[#111C30]">Failed</option>
            <option value="REVERSED" className="bg-[#111C30]">Reversed</option>
          </select>

          <select
            aria-label="Sort order"
            value={sortOrder}
            onChange={(e) => {
              setPage(1);
              setSortOrder(e.target.value as 'desc' | 'asc');
            }}
            className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none"
          >
            <option value="desc" className="bg-[#111C30]">Newest First</option>
            <option value="asc" className="bg-[#111C30]">Oldest First</option>
          </select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void fetchTransactions()} />
        ) : transactions.length === 0 ? (
          <EmptyState
            title="No matching transactions"
            description="Adjust your filters or complete a deposit, withdrawal, or transfer."
          />
        ) : (
          <>
            <TransactionTable
              transactions={transactions}
              onSelectTransaction={(tx) => navigate(`/transactions/${tx.id}`)}
            />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
