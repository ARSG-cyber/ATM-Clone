import { Link } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Cpu,
  KeyRound,
  ReceiptText,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ATM_TERMINALS } from '@/constants';
import { useAuthStore } from '@/store/authStore';
import { formatCurrency } from '@/utils/format';

export function AtmOperationsPage() {
  const { accounts, selectedAccountId, setSelectedAccountId } = useAuthStore();
  const activeAccount =
    accounts.find((a) => a.id === selectedAccountId) ??
    accounts.find((a) => a.status === 'ACTIVE') ??
    accounts[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">ATM Operations Terminal</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Select an account and launch an atomic simulated ATM transaction.
          </p>
        </div>
        <Badge tone="blue">
          <Cpu className="h-3.5 w-3.5" />
          {ATM_TERMINALS[0].code} Ready
        </Badge>
      </div>

      {/* Account Selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {accounts.map((acc) => {
          const isSelected = acc.id === activeAccount?.id;
          return (
            <button
              key={acc.id}
              type="button"
              onClick={() => setSelectedAccountId(acc.id)}
              className={`rounded-2xl border p-5 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'border-[#38BDF8]/60 bg-gradient-to-br from-[#17243A] to-[#111C30] shadow-lg'
                  : 'border-[rgba(148,163,184,0.14)] bg-[#111C30] hover:border-[rgba(148,163,184,0.3)]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                  {acc.accountType} Account
                </span>
                <Badge tone={acc.status === 'ACTIVE' ? 'green' : 'red'}>{acc.status}</Badge>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#F8FAFC] tabular-nums">
                {formatCurrency(acc.currentBalanceCents, acc.currency)}
              </p>
              <p className="mt-1 font-mono-tabular text-xs text-[#94A3B8]">{acc.accountNumber}</p>
            </button>
          );
        })}
      </div>

      {/* Operation Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <Card elevated className="flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2563EB]/15 text-[#38BDF8]">
              <ArrowUpFromLine className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-[#F8FAFC]">Cash Withdrawal</h2>
            <p className="text-xs leading-relaxed text-[#94A3B8]">
              Withdraw simulated cash with quick-amount presets, daily limit enforcement, and
              row-locked balance verification.
            </p>
          </div>
          <Link to="/withdraw">
            <Button fullWidth>Start Withdrawal</Button>
          </Link>
        </Card>

        <Card elevated className="flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#10B981]">
              <ArrowDownToLine className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-[#F8FAFC]">Cash Deposit</h2>
            <p className="text-xs leading-relaxed text-[#94A3B8]">
              Credit simulated funds immediately with atomic ledger recording and instant receipt
              reference.
            </p>
          </div>
          <Link to="/deposit">
            <Button variant="success" fullWidth>
              Start Deposit
            </Button>
          </Link>
        </Card>

        <Card elevated className="flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8]">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-[#F8FAFC]">Funds Transfer</h2>
            <p className="text-xs leading-relaxed text-[#94A3B8]">
              Send simulated funds to another VaultLine account with balanced double-entry debit
              and credit ledger rows.
            </p>
          </div>
          <Link to="/transfer">
            <Button variant="secondary" fullWidth>
              Start Transfer
            </Button>
          </Link>
        </Card>

        <Card className="flex flex-col justify-between gap-4 sm:col-span-2 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#17243A] text-[#F59E0B]">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#F8FAFC]">PIN & Statement Services</h3>
                <p className="text-xs text-[#94A3B8]">
                  Update your ATM PIN or inspect full transaction ledger receipts.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Link to="/change-pin">
                <Button variant="secondary" size="sm" leftIcon={<KeyRound className="h-3.5 w-3.5" />}>
                  Change PIN
                </Button>
              </Link>
              <Link to="/transactions">
                <Button variant="secondary" size="sm" leftIcon={<ReceiptText className="h-3.5 w-3.5" />}>
                  Transaction History
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
