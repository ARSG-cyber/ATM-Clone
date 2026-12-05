import { useEffect, useState } from 'react';
import { Cpu, Save, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { adminService } from '@/services/adminService';
import { getErrorMessage } from '@/services/api';
import type { AccountType, SystemSettingsData } from '@/types';
import { parseDollarsToCents } from '@/utils/format';

export function AdminSettingsPage() {
  const [settings, setSettings] = useState<SystemSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingType, setSavingType] = useState<AccountType | null>(null);
  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        maxWithdrawalPerTransaction: string;
        maxDailyWithdrawal: string;
        maxDailyTransfer: string;
        maxDepositPerTransaction: string;
      }
    >
  >({});

  const loadSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getSettings();
      setSettings(data);
      const nextDrafts: typeof drafts = {};
      for (const limit of data.limits) {
        nextDrafts[limit.accountType] = {
          maxWithdrawalPerTransaction: String(limit.maxWithdrawalPerTransactionCents / 100),
          maxDailyWithdrawal: String(limit.maxDailyWithdrawalCents / 100),
          maxDailyTransfer: String(limit.maxDailyTransferCents / 100),
          maxDepositPerTransaction: String(limit.maxDepositPerTransactionCents / 100),
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load system settings'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminService
      .getSettings()
      .then((data) => {
        if (!active) return;
        setSettings(data);
        const nextDrafts: typeof drafts = {};
        for (const limit of data.limits) {
          nextDrafts[limit.accountType] = {
            maxWithdrawalPerTransaction: String(limit.maxWithdrawalPerTransactionCents / 100),
            maxDailyWithdrawal: String(limit.maxDailyWithdrawalCents / 100),
            maxDailyTransfer: String(limit.maxDailyTransferCents / 100),
            maxDepositPerTransaction: String(limit.maxDepositPerTransactionCents / 100),
          };
        }
        setDrafts(nextDrafts);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Failed to load system settings'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveLimit = async (accountType: AccountType) => {
    const d = drafts[accountType];
    if (!d) return;
    const maxWithdrawalPerTransaction = parseDollarsToCents(d.maxWithdrawalPerTransaction);
    const maxDailyWithdrawal = parseDollarsToCents(d.maxDailyWithdrawal);
    const maxDailyTransfer = parseDollarsToCents(d.maxDailyTransfer);
    const maxDepositPerTransaction = parseDollarsToCents(d.maxDepositPerTransaction);

    if (
      !maxWithdrawalPerTransaction ||
      !maxDailyWithdrawal ||
      !maxDailyTransfer ||
      !maxDepositPerTransaction
    ) {
      toast.error('All transaction limit values must be positive dollar amounts');
      return;
    }

    setSavingType(accountType);
    try {
      await adminService.updateLimit(accountType, {
        maxWithdrawalPerTransaction,
        maxDailyWithdrawal,
        maxDailyTransfer,
        maxDepositPerTransaction,
      });
      toast.success(`${accountType} transaction limits updated`);
      void loadSettings();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update limits'));
    } finally {
      setSavingType(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading system configuration..." />;
  if (error || !settings) {
    return <ErrorState message={error || 'No settings available'} onRetry={() => void loadSettings()} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB]/15 text-[#38BDF8]">
          <SlidersHorizontal className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">System Settings</h1>
          <p className="text-sm text-[#94A3B8]">
            Configure simulated ATM transaction limits and inspect registered ATM terminals.
          </p>
        </div>
      </div>

      {/* Transaction Limits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {settings.limits.map((limit) => {
          const d = drafts[limit.accountType];
          if (!d) return null;
          return (
            <Card key={limit.id} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#F8FAFC]">
                  {limit.accountType} Account Limits
                </h2>
                <Badge tone="blue">{limit.currency}</Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Max Withdrawal / Txn ($)"
                  value={d.maxWithdrawalPerTransaction}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [limit.accountType]: {
                        ...prev[limit.accountType],
                        maxWithdrawalPerTransaction: e.target.value,
                      },
                    }))
                  }
                />
                <Input
                  label="Max Daily Withdrawal ($)"
                  value={d.maxDailyWithdrawal}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [limit.accountType]: {
                        ...prev[limit.accountType],
                        maxDailyWithdrawal: e.target.value,
                      },
                    }))
                  }
                />
                <Input
                  label="Max Daily Transfer ($)"
                  value={d.maxDailyTransfer}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [limit.accountType]: {
                        ...prev[limit.accountType],
                        maxDailyTransfer: e.target.value,
                      },
                    }))
                  }
                />
                <Input
                  label="Max Deposit / Txn ($)"
                  value={d.maxDepositPerTransaction}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [limit.accountType]: {
                        ...prev[limit.accountType],
                        maxDepositPerTransaction: e.target.value,
                      },
                    }))
                  }
                />
              </div>
              <Button
                isLoading={savingType === limit.accountType}
                onClick={() => void saveLimit(limit.accountType)}
                leftIcon={<Save className="h-4 w-4" />}
              >
                Save {limit.accountType} Limits
              </Button>
            </Card>
          );
        })}
      </div>

      {/* Registered ATM Terminals */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-[#38BDF8]" />
          <h2 className="text-base font-semibold text-[#F8FAFC]">Simulated ATM Terminals</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {settings.terminals.map((term) => (
            <div
              key={term.id}
              className="rounded-xl border border-[rgba(148,163,184,0.14)] bg-[#0D1628] p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-xs font-semibold text-[#38BDF8]">
                  {term.terminalCode}
                </span>
                <Badge
                  tone={
                    term.status === 'ACTIVE'
                      ? 'green'
                      : term.status === 'MAINTENANCE'
                        ? 'amber'
                        : 'red'
                  }
                >
                  {term.status}
                </Badge>
              </div>
              <p className="text-sm font-medium text-[#F8FAFC]">{term.name}</p>
              <p className="text-xs text-[#94A3B8]">{term.location}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
