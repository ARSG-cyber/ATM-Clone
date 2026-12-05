import { Wifi } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { AccountType, CardStatus } from '@/types';
import { formatCurrency } from '@/utils/format';

interface AtmCardPreviewProps {
  cardholderName: string;
  maskedNumber: string;
  cardType?: AccountType;
  expiryMonth: number;
  expiryYear: number;
  status: CardStatus;
  balanceCents?: number;
  currency?: string;
}

export function AtmCardPreview({
  cardholderName,
  maskedNumber,
  cardType = 'CHECKING',
  expiryMonth,
  expiryYear,
  status,
  balanceCents,
  currency = 'USD',
}: AtmCardPreviewProps) {
  const formattedExpiry = `${String(expiryMonth).padStart(2, '0')}/${String(expiryYear).slice(-2)}`;

  const statusTone =
    status === 'ACTIVE' ? 'green' : status === 'BLOCKED' ? 'red' : 'amber';

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#38BDF8]/25 bg-gradient-to-br from-[#172542] via-[#111C30] to-[#0B1426] p-6 shadow-[0_18px_40px_rgba(2,6,23,0.55)]">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#2563EB]/20 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-10 h-36 w-36 rounded-full bg-[#10B981]/15 blur-2xl" />

      <div className="relative flex items-start justify-between gap-2">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
            VaultLine Virtual Debit
          </span>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            {cardType === 'SAVINGS' ? 'Savings Linked Card' : 'Checking ATM Card'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Wifi className="h-4 w-4 rotate-90 text-[#94A3B8]" />
          <Badge tone={statusTone}>{status}</Badge>
        </div>
      </div>

      {/* EMV Chip visual */}
      <div className="relative mt-6 flex items-center justify-between">
        <div className="h-8 w-11 rounded-md border border-[#F59E0B]/40 bg-gradient-to-br from-[#FCD34D]/35 to-[#D97706]/25 flex items-center justify-center">
          <div className="h-4 w-6 rounded-sm border border-[#FCD34D]/40" />
        </div>
        {balanceCents !== undefined && (
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Linked Balance</p>
            <p className="text-sm font-semibold text-[#F8FAFC] tabular-nums">
              {formatCurrency(balanceCents, currency)}
            </p>
          </div>
        )}
      </div>

      <p className="relative mt-6 text-lg sm:text-xl font-medium tracking-[0.16em] text-[#F8FAFC] font-mono-tabular">
        {maskedNumber}
      </p>

      <div className="relative mt-6 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Cardholder</p>
          <p className="truncate text-sm font-semibold uppercase tracking-wide text-[#F8FAFC]">
            {cardholderName}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Expires</p>
          <p className="text-sm font-semibold text-[#F8FAFC] font-mono-tabular">
            {formattedExpiry}
          </p>
        </div>
      </div>
    </div>
  );
}
