import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeftRight, CheckCircle2, DollarSign, Landmark } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ConfirmationDialog } from '@/components/ui/Modal';
import { getErrorMessage } from '@/services/api';
import { atmService, type AtmOperationResult } from '@/services/atmService';
import { useAuthStore } from '@/store/authStore';
import { formatCurrency, generateIdempotencyKey, parseDollarsToCents } from '@/utils/format';

const transferFormSchema = z.object({
  senderAccountId: z.string().min(1, 'Select a source account'),
  receiverAccountNumber: z
    .string()
    .trim()
    .min(6, 'Enter a valid destination account number')
    .max(32),
  amountDollars: z
    .string()
    .refine((val) => parseDollarsToCents(val) !== null, 'Enter a valid positive dollar amount'),
  description: z.string().max(255).optional(),
});

type TransferFormValues = z.infer<typeof transferFormSchema>;

export function TransferPage() {
  const navigate = useNavigate();
  const { accounts, selectedAccountId, refreshAccounts } = useAuthStore();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<{
    senderAccountId: string;
    receiverAccountNumber: string;
    amountCents: number;
    description?: string;
    idempotencyKey: string;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [receipt, setReceipt] = useState<AtmOperationResult | null>(null);

  const defaultAccountId =
    selectedAccountId ??
    accounts.find((a) => a.status === 'ACTIVE')?.id ??
    accounts[0]?.id ??
    '';

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<TransferFormValues>({
    resolver: zodResolver(transferFormSchema),
    defaultValues: {
      senderAccountId: defaultAccountId,
      receiverAccountNumber: '',
      amountDollars: '',
      description: '',
    },
  });

  const watchedSenderId = useWatch({ control, name: 'senderAccountId' });
  const senderAccount = useMemo(
    () => accounts.find((a) => a.id === watchedSenderId) ?? accounts[0],
    [accounts, watchedSenderId],
  );

  const onFormValid = (values: TransferFormValues) => {
    const amountCents = parseDollarsToCents(values.amountDollars);
    if (!amountCents) return;

    setPendingPayload({
      senderAccountId: values.senderAccountId,
      receiverAccountNumber: values.receiverAccountNumber.trim(),
      amountCents,
      description: values.description?.trim() || undefined,
      idempotencyKey: generateIdempotencyKey('trf'),
    });
    setConfirmOpen(true);
  };

  const handleConfirmTransfer = async () => {
    if (!pendingPayload || isProcessing) return;
    setIsProcessing(true);
    try {
      const result = await atmService.transfer(pendingPayload);
      await refreshAccounts();
      setReceipt(result);
      setConfirmOpen(false);
      toast.success(`Transferred ${formatCurrency(pendingPayload.amountCents)}`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Transfer failed'));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Transfer Funds</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Transfer simulated funds between accounts with atomic double-entry ledger balancing.
        </p>
      </div>

      {receipt ? (
        <Card elevated className="space-y-5 border-[#10B981]/30">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#10B981]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#F8FAFC]">Transfer Completed</h2>
              <p className="text-xs text-[#94A3B8]">
                Reference:{' '}
                <span className="font-mono-tabular text-[#F8FAFC]">
                  {receipt.transaction.referenceNumber}
                </span>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#0D1628] p-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#94A3B8]">Transferred Amount</span>
              <span className="font-semibold text-[#F8FAFC] tabular-nums">
                {formatCurrency(receipt.transaction.amountCents)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#94A3B8]">Destination Account</span>
              <span className="font-mono-tabular text-[#F8FAFC]">
                {receipt.transaction.transfer?.receiverAccountNumber ?? '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#94A3B8]">Updated Sender Balance</span>
              <span className="font-semibold text-[#10B981] tabular-nums">
                {formatCurrency(receipt.updatedBalanceCents)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={() => navigate(`/transactions/${receipt.transaction.id}`)}>
              View Receipt Details
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setReceipt(null);
                setValue('amountDollars', '');
                setValue('receiverAccountNumber', '');
              }}
            >
              Another Transfer
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <form onSubmit={handleSubmit(onFormValid)} className="space-y-5" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="sender-account"
                className="block text-xs font-medium uppercase tracking-wide text-[#94A3B8]"
              >
                From Account
              </label>
              <select
                id="sender-account"
                {...register('senderAccountId')}
                className="w-full rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#38BDF8]/60 focus:outline-none"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.accountType} ({acc.accountNumber}) — {formatCurrency(acc.currentBalanceCents)} [{acc.status}]
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Destination Account Number"
              placeholder="401000002001"
              leftAddon={<Landmark className="h-4 w-4" />}
              error={errors.receiverAccountNumber?.message}
              hint="Sample simulated accounts: 401000002001 (Bob Chen) or 401000001002 (Alice Savings)"
              {...register('receiverAccountNumber')}
            />

            <div className="flex flex-wrap gap-2">
              {accounts
                .filter((a) => a.id !== watchedSenderId)
                .map((ownOther) => (
                  <button
                    key={ownOther.id}
                    type="button"
                    onClick={() =>
                      setValue('receiverAccountNumber', ownOther.accountNumber, {
                        shouldValidate: true,
                      })
                    }
                    className="rounded-lg border border-[#38BDF8]/25 bg-[#38BDF8]/10 px-2.5 py-1 text-xs text-[#38BDF8] hover:bg-[#38BDF8]/20 cursor-pointer"
                  >
                    Use My {ownOther.accountType} ({ownOther.accountNumber})
                  </button>
                ))}
              <button
                type="button"
                onClick={() =>
                  setValue('receiverAccountNumber', '401000002001', { shouldValidate: true })
                }
                className="rounded-lg border border-[rgba(148,163,184,0.2)] bg-[#17243A] px-2.5 py-1 text-xs text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                Use Demo Recipient (401000002001)
              </button>
            </div>

            <Input
              label="Transfer Amount (USD)"
              placeholder="150.00"
              inputMode="decimal"
              leftAddon={<DollarSign className="h-4 w-4" />}
              error={errors.amountDollars?.message}
              hint={
                senderAccount
                  ? `Available balance: ${formatCurrency(senderAccount.currentBalanceCents)}`
                  : undefined
              }
              {...register('amountDollars')}
            />

            <Input
              label="Reference Note (Optional)"
              placeholder="Shared expense or savings transfer"
              error={errors.description?.message}
              {...register('description')}
            />

            <Button
              type="submit"
              fullWidth
              size="lg"
              leftIcon={<ArrowLeftRight className="h-4 w-4" />}
            >
              Review Transfer
            </Button>
          </form>
        </Card>
      )}

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleConfirmTransfer()}
        isLoading={isProcessing}
        title="Confirm Funds Transfer"
        description="Verify the recipient account and amount. Transfers execute atomically in PostgreSQL."
        confirmLabel="Send Transfer"
        details={
          pendingPayload
            ? [
                { label: 'From Account', value: senderAccount?.accountNumber ?? '' },
                { label: 'To Account', value: pendingPayload.receiverAccountNumber },
                { label: 'Amount', value: formatCurrency(pendingPayload.amountCents) },
              ]
            : []
        }
      />
    </div>
  );
}
