import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowDownToLine, CheckCircle2, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ConfirmationDialog } from '@/components/ui/Modal';
import { ATM_TERMINALS } from '@/constants';
import { getErrorMessage } from '@/services/api';
import { atmService, type AtmOperationResult } from '@/services/atmService';
import { useAuthStore } from '@/store/authStore';
import { formatCurrency, generateIdempotencyKey, parseDollarsToCents } from '@/utils/format';

const depositFormSchema = z.object({
  accountId: z.string().min(1, 'Select an account'),
  amountDollars: z
    .string()
    .refine((val) => parseDollarsToCents(val) !== null, 'Enter a valid positive dollar amount'),
  terminalCode: z.string().min(1),
  description: z.string().max(255).optional(),
});

type DepositFormValues = z.infer<typeof depositFormSchema>;

export function DepositPage() {
  const navigate = useNavigate();
  const { accounts, selectedAccountId, refreshAccounts } = useAuthStore();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<{
    accountId: string;
    amountCents: number;
    terminalCode: string;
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
  } = useForm<DepositFormValues>({
    resolver: zodResolver(depositFormSchema),
    defaultValues: {
      accountId: defaultAccountId,
      amountDollars: '',
      terminalCode: ATM_TERMINALS[0].code,
      description: '',
    },
  });

  const watchedAccountId = useWatch({ control, name: 'accountId' });
  const currentAccount = useMemo(
    () => accounts.find((a) => a.id === watchedAccountId) ?? accounts[0],
    [accounts, watchedAccountId],
  );

  const onFormValid = (values: DepositFormValues) => {
    const amountCents = parseDollarsToCents(values.amountDollars);
    if (!amountCents) return;

    setPendingPayload({
      accountId: values.accountId,
      amountCents,
      terminalCode: values.terminalCode,
      description: values.description?.trim() || undefined,
      idempotencyKey: generateIdempotencyKey('dep'),
    });
    setConfirmOpen(true);
  };

  const handleConfirmDeposit = async () => {
    if (!pendingPayload || isProcessing) return;
    setIsProcessing(true);
    try {
      const result = await atmService.deposit(pendingPayload);
      await refreshAccounts();
      setReceipt(result);
      setConfirmOpen(false);
      toast.success(`Deposited ${formatCurrency(pendingPayload.amountCents)}`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Deposit failed'));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Deposit Cash</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Credit simulated cash directly into your selected checking or savings account.
        </p>
      </div>

      {receipt ? (
        <Card elevated className="space-y-5 border-[#10B981]/30">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#10B981]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#F8FAFC]">Deposit Completed</h2>
              <p className="text-xs text-[#94A3B8]">
                Reference: <span className="font-mono-tabular text-[#F8FAFC]">{receipt.transaction.referenceNumber}</span>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#0D1628] p-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#94A3B8]">Credited Amount</span>
              <span className="font-semibold text-[#10B981] tabular-nums">
                +{formatCurrency(receipt.transaction.amountCents)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#94A3B8]">Updated Balance</span>
              <span className="font-semibold text-[#F8FAFC] tabular-nums">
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
              }}
            >
              Another Deposit
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <form onSubmit={handleSubmit(onFormValid)} className="space-y-5" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="deposit-account"
                className="block text-xs font-medium uppercase tracking-wide text-[#94A3B8]"
              >
                Destination Account
              </label>
              <select
                id="deposit-account"
                {...register('accountId')}
                className="w-full rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#38BDF8]/60 focus:outline-none"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.accountType} ({acc.accountNumber}) — {formatCurrency(acc.currentBalanceCents)} [{acc.status}]
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              {[5000, 10000, 25000, 50000].map((cents) => (
                <button
                  key={cents}
                  type="button"
                  onClick={() =>
                    setValue('amountDollars', String(cents / 100), { shouldValidate: true })
                  }
                  className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] py-2 text-sm font-semibold text-[#F8FAFC] hover:border-[#10B981]/50 hover:bg-[#17243A] transition-colors cursor-pointer tabular-nums"
                >
                  +${cents / 100}
                </button>
              ))}
            </div>

            <Input
              label="Deposit Amount (USD)"
              placeholder="250.00"
              inputMode="decimal"
              leftAddon={<DollarSign className="h-4 w-4" />}
              error={errors.amountDollars?.message}
              hint={
                currentAccount?.limits
                  ? `Max deposit per transaction: ${formatCurrency(currentAccount.limits.maxDepositPerTransactionCents)}`
                  : undefined
              }
              {...register('amountDollars')}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="deposit-terminal"
                  className="block text-xs font-medium uppercase tracking-wide text-[#94A3B8]"
                >
                  Simulated Terminal
                </label>
                <select
                  id="deposit-terminal"
                  {...register('terminalCode')}
                  className="w-full rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#38BDF8]/60 focus:outline-none"
                >
                  {ATM_TERMINALS.map((t) => (
                    <option key={t.code} value={t.code}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Memo (Optional)"
                placeholder="ATM Cash Deposit"
                error={errors.description?.message}
                {...register('description')}
              />
            </div>

            <Button
              type="submit"
              variant="success"
              fullWidth
              size="lg"
              leftIcon={<ArrowDownToLine className="h-4 w-4" />}
            >
              Review Deposit
            </Button>
          </form>
        </Card>
      )}

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleConfirmDeposit()}
        isLoading={isProcessing}
        variant="success"
        title="Confirm Cash Deposit"
        description="Verify the destination account and simulated deposit amount."
        confirmLabel="Confirm Deposit"
        details={
          pendingPayload
            ? [
                { label: 'Account', value: currentAccount?.accountNumber ?? '' },
                { label: 'Amount', value: formatCurrency(pendingPayload.amountCents) },
                { label: 'Terminal', value: pendingPayload.terminalCode },
              ]
            : []
        }
      />
    </div>
  );
}
