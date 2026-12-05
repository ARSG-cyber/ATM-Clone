import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight } from 'lucide-react';
import { Table, type TableColumn } from '@/components/ui/Table';
import type { TransactionRecord } from '@/types';
import { formatCurrency, formatDateTime } from '@/utils/format';
import { TransactionStatusBadge } from './TransactionStatusBadge';

interface TransactionTableProps {
  transactions: TransactionRecord[];
  onSelectTransaction?: (tx: TransactionRecord) => void;
  showCustomer?: boolean;
}

export function TransactionTable({
  transactions,
  onSelectTransaction,
  showCustomer = false,
}: TransactionTableProps) {
  const columns: TableColumn<TransactionRecord>[] = [
    {
      key: 'reference',
      header: 'Reference',
      render: (tx) => (
        <div>
          <p className="font-mono-tabular text-xs font-semibold text-[#F8FAFC]">
            {tx.referenceNumber}
          </p>
          {tx.description && (
            <p className="max-w-[220px] truncate text-xs text-[#94A3B8]">{tx.description}</p>
          )}
        </div>
      ),
    },
    ...(showCustomer
      ? [
          {
            key: 'customer',
            header: 'Customer / Account',
            render: (tx: TransactionRecord) => (
              <div>
                <p className="text-xs font-medium text-[#F8FAFC]">
                  {tx.account?.customer
                    ? `${tx.account.customer.firstName} ${tx.account.customer.lastName}`
                    : '—'}
                </p>
                <p className="font-mono-tabular text-[11px] text-[#94A3B8]">
                  {tx.account?.accountNumber}
                </p>
              </div>
            ),
          },
        ]
      : []),
    {
      key: 'type',
      header: 'Type',
      render: (tx) => (
        <div className="inline-flex items-center gap-2 text-xs font-medium text-[#F8FAFC]">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              tx.direction === 'CREDIT'
                ? 'bg-[#10B981]/15 text-[#10B981]'
                : tx.transactionType === 'TRANSFER'
                  ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                  : 'bg-[#F59E0B]/15 text-[#F59E0B]'
            }`}
          >
            {tx.transactionType === 'TRANSFER' ? (
              <ArrowLeftRight className="h-3.5 w-3.5" />
            ) : tx.direction === 'CREDIT' ? (
              <ArrowDownLeft className="h-3.5 w-3.5" />
            ) : (
              <ArrowUpRight className="h-3.5 w-3.5" />
            )}
          </span>
          <span>{tx.transactionType}</span>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Date & Time',
      render: (tx) => (
        <span className="text-xs text-[#94A3B8]">{formatDateTime(tx.createdAt)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (tx) => <TransactionStatusBadge status={tx.status} />,
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (tx) => {
        const isCredit = tx.direction === 'CREDIT';
        return (
          <span
            className={`font-mono-tabular text-sm font-semibold ${
              isCredit ? 'text-[#10B981]' : 'text-[#F8FAFC]'
            }`}
          >
            {isCredit ? '+' : '-'}
            {formatCurrency(tx.amountCents, tx.currency)}
          </span>
        );
      },
    },
  ];

  return (
    <Table
      columns={columns}
      data={transactions}
      keyExtractor={(tx) => tx.id}
      onRowClick={onSelectTransaction}
    />
  );
}
