import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { TransactionStatusBadge } from '@/components/atm/TransactionStatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { getErrorMessage } from '@/services/api';
import { atmService } from '@/services/atmService';
import type { TransactionRecord } from '@/types';
import { formatCurrency, formatDateTime } from '@/utils/format';

export function TransactionDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tx, setTx] = useState<TransactionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    atmService
      .getTransactionById(id)
      .then((res) => {
        if (active) setTx(res);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Unable to load transaction details'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading transaction receipt..." />;
  if (error || !tx) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate('/transactions')} leftIcon={<ArrowLeft className="h-4 w-4" />}>
          Back to Transactions
        </Button>
        <ErrorState message={error || 'Transaction not found'} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/transactions')}
        leftIcon={<ArrowLeft className="h-4 w-4" />}
      >
        Back to Transactions
      </Button>

      <Card elevated className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[rgba(148,163,184,0.14)] pb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <FileText className="h-5 w-5 text-[#38BDF8]" />
              <h1 className="text-xl font-bold text-[#F8FAFC]">{tx.transactionType} Receipt</h1>
              <TransactionStatusBadge status={tx.status} />
            </div>
            <p className="mt-1 font-mono-tabular text-xs text-[#94A3B8]">
              Reference: {tx.referenceNumber}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-[#94A3B8]">Amount</p>
            <p
              className={`text-2xl font-bold tabular-nums ${
                tx.direction === 'CREDIT' ? 'text-[#10B981]' : 'text-[#F8FAFC]'
              }`}
            >
              {tx.direction === 'CREDIT' ? '+' : '-'}
              {formatCurrency(tx.amountCents, tx.currency)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-xl bg-[#0D1628] p-4 space-y-2 border border-[rgba(148,163,184,0.1)]">
            <p className="text-xs uppercase tracking-wider text-[#94A3B8]">Account</p>
            <p className="font-mono-tabular font-medium text-[#F8FAFC]">
              {tx.account?.accountNumber ?? tx.accountId}
            </p>
            <p className="text-xs text-[#94A3B8]">{tx.account?.accountType}</p>
          </div>

          <div className="rounded-xl bg-[#0D1628] p-4 space-y-2 border border-[rgba(148,163,184,0.1)]">
            <p className="text-xs uppercase tracking-wider text-[#94A3B8]">Timestamp</p>
            <p className="font-medium text-[#F8FAFC]">{formatDateTime(tx.createdAt)}</p>
            <p className="text-xs text-[#94A3B8]">
              {tx.terminal ? `${tx.terminal.terminalCode} · ${tx.terminal.name}` : 'Web ATM Channel'}
            </p>
          </div>
        </div>

        {tx.description && (
          <div className="rounded-xl bg-[#0D1628] p-4 border border-[rgba(148,163,184,0.1)]">
            <p className="text-xs uppercase tracking-wider text-[#94A3B8]">Description</p>
            <p className="mt-1 text-sm text-[#F8FAFC]">{tx.description}</p>
          </div>
        )}

        {tx.transfer && (
          <div className="rounded-xl bg-[#0D1628] p-4 border border-[rgba(148,163,184,0.1)] space-y-2">
            <p className="text-xs uppercase tracking-wider text-[#94A3B8]">Transfer Parties</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[#94A3B8]">Sender: </span>
                <span className="text-[#F8FAFC] font-medium">
                  {tx.transfer.senderName} ({tx.transfer.senderAccountNumber})
                </span>
              </div>
              <div>
                <span className="text-[#94A3B8]">Receiver: </span>
                <span className="text-[#F8FAFC] font-medium">
                  {tx.transfer.receiverName} ({tx.transfer.receiverAccountNumber})
                </span>
              </div>
            </div>
          </div>
        )}

        {tx.ledgerEntries && tx.ledgerEntries.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Double-Entry Ledger Movements
            </p>
            <div className="space-y-2">
              {tx.ledgerEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-xl border border-[rgba(148,163,184,0.12)] bg-[#0D1628] px-4 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <Badge tone={entry.entryType === 'CREDIT' ? 'green' : 'blue'}>
                      {entry.entryType}
                    </Badge>
                    <span className="font-mono-tabular text-[#94A3B8]">{entry.accountId}</span>
                  </div>
                  <span className="font-mono-tabular font-semibold text-[#F8FAFC]">
                    {formatCurrency(entry.amountCents, tx.currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
