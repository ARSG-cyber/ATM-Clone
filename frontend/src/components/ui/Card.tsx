import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  elevated?: boolean;
  noPadding?: boolean;
}

export function Card({
  children,
  elevated = false,
  noPadding = false,
  className = '',
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-[rgba(148,163,184,0.14)] shadow-[0_12px_32px_rgba(3,7,18,0.35)] ${
        elevated
          ? 'bg-gradient-to-b from-[#17243A] to-[#111C30]'
          : 'bg-[#111C30]'
      } ${noPadding ? '' : 'p-5 sm:p-6'} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
