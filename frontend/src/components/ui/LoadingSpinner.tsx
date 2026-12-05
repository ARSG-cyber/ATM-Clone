import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  label?: string;
  fullScreen?: boolean;
}

export function LoadingSpinner({ label = 'Loading...', fullScreen = false }: LoadingSpinnerProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-[#94A3B8] ${
        fullScreen ? 'min-h-screen bg-[#080F1F]' : 'py-12'
      }`}
    >
      <Loader2 className="h-7 w-7 animate-spin text-[#38BDF8]" />
      <span className="text-xs font-medium tracking-wide">{label}</span>
    </div>
  );
}
