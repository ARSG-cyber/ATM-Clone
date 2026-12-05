import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { AppLogo } from '@/components/shared/AppLogo';

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  subtitle: string;
  badgeText?: string;
}

export function AuthLayout({
  children,
  title,
  subtitle,
  badgeText = 'Educational ATM Simulation',
}: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-[#080F1F] px-4 py-10 overflow-hidden">
      {/* Subtle dark ambient gradients */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#2563EB]/15 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full bg-[#10B981]/10 blur-3xl" />

      <div className="relative mx-auto w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <AppLogo />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/25 bg-[#10B981]/10 px-3 py-1 text-[11px] font-medium text-[#34D399]">
            <ShieldCheck className="h-3.5 w-3.5" />
            {badgeText}
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">{title}</h1>
            <p className="mt-1 text-sm text-[#94A3B8]">{subtitle}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[#111C30]/95 p-6 sm:p-7 shadow-[0_20px_50px_rgba(2,6,23,0.65)] backdrop-blur-md">
          {children}
        </div>

        <p className="text-center text-[11px] leading-relaxed text-[#64748B]">
          Simulated educational banking environment. Never enter real debit cards, PINs, or
          personal banking credentials.
        </p>
      </div>
    </div>
  );
}
