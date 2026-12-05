import { Link } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  KeyRound,
} from 'lucide-react';

const ACTIONS = [
  {
    label: 'Withdraw Cash',
    description: 'Dispense simulated cash',
    to: '/withdraw',
    icon: ArrowUpFromLine,
    tone: 'text-[#38BDF8] bg-[#2563EB]/15',
  },
  {
    label: 'Deposit Cash',
    description: 'Credit your account',
    to: '/deposit',
    icon: ArrowDownToLine,
    tone: 'text-[#10B981] bg-[#10B981]/15',
  },
  {
    label: 'Transfer Funds',
    description: 'Send to another account',
    to: '/transfer',
    icon: ArrowLeftRight,
    tone: 'text-[#38BDF8] bg-[#38BDF8]/15',
  },
  {
    label: 'Change PIN',
    description: 'Update card security',
    to: '/change-pin',
    icon: KeyRound,
    tone: 'text-[#F59E0B] bg-[#F59E0B]/15',
  },
] as const;

export function QuickActionsGrid() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {ACTIONS.map((action) => {
        const Icon = action.icon;
        return (
          <Link
            key={action.to}
            to={action.to}
            className="group rounded-2xl border border-[rgba(148,163,184,0.14)] bg-[#111C30] p-4 transition-all hover:border-[#38BDF8]/40 hover:bg-[#17243A]"
          >
            <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl ${action.tone}`}>
              <Icon className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[#F8FAFC] group-hover:text-[#38BDF8] transition-colors">
              {action.label}
            </p>
            <p className="mt-0.5 text-xs text-[#94A3B8]">{action.description}</p>
          </Link>
        );
      })}
    </div>
  );
}
