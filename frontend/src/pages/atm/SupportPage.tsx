import { LifeBuoy, Lock, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';

export function SupportPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Simulator Support & Security</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Guidance on using the VaultLine Educational ATM Simulator safely.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="space-y-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB]/15 text-[#38BDF8]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">Educational Scope</h2>
          <p className="text-xs leading-relaxed text-[#94A3B8]">
            All balances, ATM cards, and ledger entries are simulated inside your local PostgreSQL
            database. No real card networks or financial institutions are connected.
          </p>
        </Card>

        <Card className="space-y-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#10B981]">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">Card Lockouts</h2>
          <p className="text-xs leading-relaxed text-[#94A3B8]">
            Entering an incorrect PIN 5 consecutive times automatically triggers a 15-minute
            security lockout. An administrator can also block or reactivate cards in the Admin
            Portal.
          </p>
        </Card>

        <Card className="md:col-span-2 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
            <LifeBuoy className="h-4 w-4 text-[#38BDF8]" />
            <span>Need Administrative Assistance?</span>
          </div>
          <p className="text-xs leading-relaxed text-[#94A3B8]">
            Contact your local system administrator or sign into the Admin Portal (`/admin/login`)
            to issue new simulated cards, adjust account limits, or unfreeze accounts.
          </p>
        </Card>
      </div>
    </div>
  );
}
