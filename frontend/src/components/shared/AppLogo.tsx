import { ShieldCheck } from 'lucide-react';

interface AppLogoProps {
  collapsed?: boolean;
  subtitle?: string;
}

export function AppLogo({ collapsed = false, subtitle = 'ATM Simulator' }: AppLogoProps) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white shadow-[0_6px_20px_rgba(37,99,235,0.35)]">
        <ShieldCheck className="h-5 w-5" />
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-tight text-[#F8FAFC]">
            VaultLine
          </p>
          <p className="truncate text-[11px] font-medium tracking-wide text-[#38BDF8]">
            {subtitle}
          </p>
        </div>
      )}
    </div>
  );
}
