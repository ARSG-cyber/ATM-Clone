interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-[#17243A]/80 ${className}`}
      aria-hidden="true"
    />
  );
}
