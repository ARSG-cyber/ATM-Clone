import { Badge } from '@/components/ui/Badge';
import type { TransactionStatus } from '@/types';

interface TransactionStatusBadgeProps {
  status: TransactionStatus;
}

export function TransactionStatusBadge({ status }: TransactionStatusBadgeProps) {
  const tone =
    status === 'COMPLETED'
      ? 'green'
      : status === 'PENDING'
        ? 'amber'
        : status === 'FAILED'
          ? 'red'
          : 'neutral';

  const label =
    status === 'COMPLETED'
      ? 'Completed'
      : status === 'PENDING'
        ? 'Pending'
        : status === 'FAILED'
          ? 'Failed'
          : 'Reversed';

  return <Badge tone={tone}>{label}</Badge>;
}
