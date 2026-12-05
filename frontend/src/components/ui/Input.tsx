import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftAddon?: ReactNode;
  rightAddon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftAddon, rightAddon, id, className = '', ...props }, ref) => {
    const inputId = id || props.name;
    return (
      <div className="space-y-1.5 w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-medium tracking-wide text-[#94A3B8] uppercase"
          >
            {label}
          </label>
        )}
        <div
          className={`flex items-center rounded-xl bg-[#0D1628] border transition-colors ${
            error
              ? 'border-[#EF4444]/70 focus-within:border-[#EF4444]'
              : 'border-[rgba(148,163,184,0.16)] focus-within:border-[#38BDF8]/60'
          }`}
        >
          {leftAddon && <div className="pl-3.5 text-[#94A3B8] shrink-0">{leftAddon}</div>}
          <input
            ref={ref}
            id={inputId}
            className={`w-full bg-transparent px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none disabled:opacity-60 ${className}`}
            {...props}
          />
          {rightAddon && <div className="pr-3 text-[#94A3B8] shrink-0">{rightAddon}</div>}
        </div>
        {error ? (
          <p className="text-xs text-[#FCA5A5]" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p className="text-xs text-[#64748B]">{hint}</p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = 'Input';
