import type { ReactNode } from 'react';

type BadgeTone = 'neutral' | 'blue' | 'green' | 'amber' | 'red';

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[#17243A] text-[#94A3B8] border-[rgba(148,163,184,0.18)]',
  blue: 'bg-[#2563EB]/15 text-[#38BDF8] border-[#38BDF8]/25',
  green: 'bg-[#10B981]/15 text-[#34D399] border-[#10B981]/25',
  amber: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/25',
  red: 'bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/25',
};

export function Badge({ children, tone = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
