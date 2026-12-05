import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/utils/format';

interface BalanceCardProps {
  title: string;
  amountCents: number;
  currency?: string;
  subtitle?: string;
  icon?: ReactNode;
  accent?: 'blue' | 'green' | 'sky';
}

export function BalanceCard({
  title,
  amountCents,
  currency = 'USD',
  subtitle,
  icon,
  accent = 'blue',
}: BalanceCardProps) {
  const iconBg =
    accent === 'green'
      ? 'bg-[#10B981]/15 text-[#10B981]'
      : accent === 'sky'
        ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
        : 'bg-[#2563EB]/15 text-[#38BDF8]';

  return (
    <Card elevated className="flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">{title}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC] tabular-nums">
            {formatCurrency(amountCents, currency)}
          </p>
        </div>
        {icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
            {icon}
          </div>
        )}
      </div>
      {subtitle && <p className="text-xs text-[#94A3B8]">{subtitle}</p>}
    </Card>
  );
}
