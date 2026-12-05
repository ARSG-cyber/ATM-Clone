import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  Landmark,
  ReceiptText,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TransactionStatusBadge } from '@/components/atm/TransactionStatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { adminService } from '@/services/adminService';
import { getErrorMessage } from '@/services/api';
import type { AdminDashboardData } from '@/types';
import { formatCurrency, formatDateTime } from '@/utils/format';

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getDashboard();
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load admin dashboard'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminService
      .getDashboard()
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Failed to load admin dashboard'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error || 'No dashboard data'} onRetry={() => void loadDashboard()} />;
  }

  const statCards = [
    {
      label: 'Total Customers',
      value: String(data.metrics.totalCustomers),
      icon: Users,
      tone: 'bg-[#2563EB]/15 text-[#38BDF8]',
    },
    {
      label: 'Total Accounts',
      value: String(data.metrics.totalAccounts),
      icon: Landmark,
      tone: 'bg-[#38BDF8]/15 text-[#38BDF8]',
    },
    {
      label: 'Total Simulated Liquidity',
      value: formatCurrency(data.metrics.totalBalanceCents),
      icon: Wallet,
      tone: 'bg-[#10B981]/15 text-[#10B981]',
    },
    {
      label: 'Total Transactions',
      value: String(data.metrics.totalTransactions),
      icon: ReceiptText,
      tone: 'bg-[#2563EB]/15 text-[#38BDF8]',
    },
    {
      label: 'Daily Deposits (UTC)',
      value: formatCurrency(data.metrics.dailyDepositsCents),
      icon: ArrowDownToLine,
      tone: 'bg-[#10B981]/15 text-[#10B981]',
    },
    {
      label: 'Daily Withdrawals (UTC)',
      value: formatCurrency(data.metrics.dailyWithdrawalsCents),
      icon: ArrowUpFromLine,
      tone: 'bg-[#F59E0B]/15 text-[#F59E0B]',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">System Dashboard</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Live PostgreSQL telemetry across simulated customers, accounts, and ATM transactions.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} elevated className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
                  {item.label}
                </p>
                <p className="mt-2 text-2xl font-bold text-[#F8FAFC] tabular-nums">{item.value}</p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.tone}`}>
                <Icon className="h-5 w-5" />
              </div>
            </Card>
          );
        })}
      </div>

      {/* 7-Day Transaction Volume Chart */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC]">7-Day Transaction Volume</h2>
            <p className="text-xs text-[#94A3B8]">
              Daily completed deposits, withdrawals, and transfers
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
              Deposits
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
              Withdrawals
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" />
              Transfers
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.volumeChart} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(d: string) => d.slice(5)}
              />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `$${Math.round(v / 100)}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#111C30',
                  borderColor: 'rgba(148,163,184,0.2)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#F8FAFC',
                }}
                formatter={(val: unknown, name: unknown) => [
                  formatCurrency(Number(val ?? 0)),
                  String(name).replace('Cents', ''),
                ]}
              />
              <Bar dataKey="depositsCents" name="Deposits" fill="#10B981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="withdrawalsCents" name="Withdrawals" fill="#2563EB" radius={[4, 4, 0, 0]} />
              <Bar dataKey="transfersCents" name="Transfers" fill="#38BDF8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Recent Transactions & Audit Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#F8FAFC]">Recent Transactions</h2>
            <Link to="/admin/transactions" className="text-xs text-[#38BDF8] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.recentTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl border border-[rgba(148,163,184,0.1)] bg-[#0D1628] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-[#F8FAFC] truncate">{tx.customerName}</p>
                  <p className="font-mono-tabular text-[11px] text-[#94A3B8]">
                    {tx.referenceNumber} · {tx.transactionType}
                  </p>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <p className="font-mono-tabular font-semibold text-[#F8FAFC]">
                    {formatCurrency(tx.amountCents)}
                  </p>
                  <TransactionStatusBadge status={tx.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#38BDF8]" />
              <h2 className="text-base font-semibold text-[#F8FAFC]">Recent Audit Events</h2>
            </div>
            <Link to="/admin/audit-logs" className="text-xs text-[#38BDF8] hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.recentActivity.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[rgba(148,163,184,0.1)] bg-[#0D1628] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <Badge tone="blue">{log.action}</Badge>
                  <p className="mt-1 text-[11px] text-[#94A3B8] truncate">
                    {log.user ? `${log.user.firstName} ${log.user.lastName}` : 'System'} ·{' '}
                    {log.entityType}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-[#64748B]">
                  {formatDateTime(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
