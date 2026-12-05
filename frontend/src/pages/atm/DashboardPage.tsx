import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Landmark,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { AtmCardPreview } from '@/components/atm/AtmCardPreview';
import { BalanceCard } from '@/components/atm/BalanceCard';
import { MonthlyTransactionChart, type MonthlyChartPoint } from '@/components/atm/MonthlyTransactionChart';
import { QuickActionsGrid } from '@/components/atm/QuickActionsGrid';
import { TransactionTable } from '@/components/atm/TransactionTable';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { accountService } from '@/services/accountService';
import { getErrorMessage } from '@/services/api';
import { atmService } from '@/services/atmService';
import { useAuthStore } from '@/store/authStore';
import type { AtmCard, TransactionRecord } from '@/types';
import { formatCurrency, formatShortDate, maskAccountNumber } from '@/utils/format';

export function DashboardPage() {
  const navigate = useNavigate();
  const { user, accounts, selectedAccountId, setSelectedAccountId, refreshAccounts } =
    useAuthStore();

  const [cards, setCards] = useState<AtmCard[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const [, cardList, txRes] = await Promise.all([
        refreshAccounts(),
        accountService.getMyCards(),
        atmService.listTransactions({ page: 1, limit: 25, sortBy: 'createdAt', sortOrder: 'desc' }),
      ]);
      setCards(cardList);
      setTransactions(txRes.items);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load your dashboard'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      refreshAccounts(),
      accountService.getMyCards(),
      atmService.listTransactions({ page: 1, limit: 25, sortBy: 'createdAt', sortOrder: 'desc' }),
    ])
      .then(([, cardList, txRes]) => {
        if (!active) return;
        setCards(cardList);
        setTransactions(txRes.items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err, 'Unable to load your dashboard'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshAccounts]);

  const activeAccount =
    accounts.find((a) => a.id === selectedAccountId) ??
    accounts.find((a) => a.status === 'ACTIVE') ??
    accounts[0];

  const totalBalanceCents = accounts.reduce((sum, a) => sum + a.currentBalanceCents, 0);
  const availableBalanceCents =
    activeAccount?.status === 'ACTIVE' ? activeAccount.currentBalanceCents : 0;

  const primaryCard =
    cards.find((c) => c.accountId === activeAccount?.id) ?? cards[0];

  const stats = useMemo(() => {
    let totalInflow = 0;
    let totalOutflow = 0;
    const byDate = new Map<string, MonthlyChartPoint>();

    for (const tx of transactions) {
      if (tx.status !== 'COMPLETED') continue;
      const dayLabel = formatShortDate(tx.createdAt);
      const entry = byDate.get(dayLabel) ?? { label: dayLabel, deposits: 0, withdrawals: 0 };

      if (tx.direction === 'CREDIT') {
        totalInflow += tx.amountCents;
        entry.deposits += tx.amountCents;
      } else {
        totalOutflow += tx.amountCents;
        entry.withdrawals += tx.amountCents;
      }
      byDate.set(dayLabel, entry);
    }

    const chartData = Array.from(byDate.values()).reverse();
    if (chartData.length === 0) {
      chartData.push({ label: 'Today', deposits: 0, withdrawals: 0 });
    }

    return {
      totalInflow,
      totalOutflow,
      txCount: transactions.length,
      chartData,
    };
  }, [transactions]);

  if (loading && accounts.length === 0) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void loadDashboard()} />;
  }

  return (
    <div className="space-y-6">
      {/* Welcome & Account Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
              Welcome back, {user?.firstName}
            </h1>
            <Badge tone={activeAccount?.status === 'ACTIVE' ? 'green' : 'amber'}>
              {activeAccount?.status ?? 'ACTIVE'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Manage your simulated ATM accounts, cash operations, and real-time ledger activity.
          </p>
        </div>

        {accounts.length > 1 && (
          <div className="flex items-center gap-2 flex-wrap">
            {accounts.map((acc) => {
              const selected = acc.id === activeAccount?.id;
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setSelectedAccountId(acc.id)}
                  className={`rounded-xl border px-3.5 py-2 text-left text-xs transition-all cursor-pointer ${
                    selected
                      ? 'border-[#38BDF8]/50 bg-[#17243A] text-[#F8FAFC]'
                      : 'border-[rgba(148,163,184,0.14)] bg-[#111C30] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  <span className="font-semibold">{acc.accountType}</span>{' '}
                  <span className="font-mono-tabular text-[11px]">
                    {maskAccountNumber(acc.accountNumber)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Top Balance & Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <BalanceCard
          title="Total Portfolio Balance"
          amountCents={totalBalanceCents}
          subtitle={`Across ${accounts.length} simulated ${accounts.length === 1 ? 'account' : 'accounts'}`}
          icon={<Wallet className="h-5 w-5" />}
          accent="blue"
        />
        <BalanceCard
          title="Available ATM Balance"
          amountCents={availableBalanceCents}
          subtitle={
            activeAccount
              ? `${activeAccount.accountType} · ${activeAccount.accountNumber}`
              : 'No active account'
          }
          icon={<Landmark className="h-5 w-5" />}
          accent="green"
        />
        <Card elevated className="flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
                Activity Summary
              </p>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-2xl font-bold text-[#F8FAFC] tabular-nums">
                  {stats.txCount}
                </span>
                <span className="text-xs text-[#94A3B8]">recent operations</span>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8]">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-[rgba(148,163,184,0.12)] pt-3 text-xs">
            <div>
              <p className="text-[#94A3B8]">Credits</p>
              <p className="font-semibold text-[#10B981] tabular-nums">
                +{formatCurrency(stats.totalInflow)}
              </p>
            </div>
            <div>
              <p className="text-[#94A3B8]">Outflows</p>
              <p className="font-semibold text-[#F8FAFC] tabular-nums">
                -{formatCurrency(stats.totalOutflow)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Quick ATM Actions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#94A3B8]">
            Quick ATM Actions
          </h2>
          <Link
            to="/atm"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] hover:underline"
          >
            Open ATM Console <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <QuickActionsGrid />
      </section>

      {/* Chart + ATM Card Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <MonthlyTransactionChart
            data={stats.chartData}
            title="Cash Flow Overview"
            subtitle="Recent simulated deposits vs. withdrawals & transfers"
          />
        </div>

        <div className="space-y-4">
          {primaryCard ? (
            <AtmCardPreview
              cardholderName={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`}
              maskedNumber={primaryCard.maskedNumber}
              cardType={primaryCard.account?.accountType ?? activeAccount?.accountType}
              expiryMonth={primaryCard.expiryMonth}
              expiryYear={primaryCard.expiryYear}
              status={primaryCard.status}
              balanceCents={primaryCard.account?.currentBalanceCents ?? activeAccount?.currentBalanceCents}
            />
          ) : (
            <Card className="flex h-full items-center justify-center text-center">
              <p className="text-sm text-[#94A3B8]">No ATM card linked yet.</p>
            </Card>
          )}

          <Card className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#F8FAFC]">
                <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                Daily ATM Limits
              </span>
              <span className="text-[#94A3B8]">{activeAccount?.accountType}</span>
            </div>
            {activeAccount?.limits ? (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#94A3B8]">Max Per Withdrawal</span>
                  <span className="font-mono-tabular text-[#F8FAFC]">
                    {formatCurrency(activeAccount.limits.maxWithdrawalPerTransactionCents)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A3B8]">Daily Withdrawal Cap</span>
                  <span className="font-mono-tabular text-[#F8FAFC]">
                    {formatCurrency(activeAccount.limits.maxDailyWithdrawalCents)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#94A3B8]">Daily Transfer Cap</span>
                  <span className="font-mono-tabular text-[#F8FAFC]">
                    {formatCurrency(activeAccount.limits.maxDailyTransferCents)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#94A3B8]">Standard educational limits active.</p>
            )}
          </Card>
        </div>
      </div>

      {/* Recent Transactions */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#38BDF8]" />
            <h2 className="text-base font-semibold text-[#F8FAFC]">Recent Transactions</h2>
          </div>
          <Link to="/transactions">
            <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              View All
            </Button>
          </Link>
        </div>

        {transactions.length === 0 ? (
          <EmptyState
            title="No transactions yet"
            description="Your deposits, withdrawals, and transfers will appear here once processed."
          />
        ) : (
          <TransactionTable
            transactions={transactions.slice(0, 6)}
            onSelectTransaction={(tx) => navigate(`/transactions/${tx.id}`)}
          />
        )}
      </Card>
    </div>
  );
}
