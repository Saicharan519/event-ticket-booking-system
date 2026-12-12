export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`ep-skeleton rounded-lg ${className}`}
      aria-hidden="true"
    />
  );
}

export function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-hairline bg-surface shadow-card">
      <Skeleton className="aspect-[16/10] w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-3.5 w-3/5" />
        <Skeleton className="h-1.5 w-full rounded-full" />
        <div className="flex items-center justify-between pt-2">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function TicketCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-card border border-hairline bg-surface shadow-card sm:flex-row">
      <Skeleton className="h-32 w-full rounded-none sm:h-auto sm:w-44" />
      <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="space-y-2.5">
          <Skeleton className="h-4 w-28 rounded-full" />
          <Skeleton className="h-5 w-56" />
          <Skeleton className="h-3.5 w-44" />
        </div>
        <div className="space-y-2 sm:items-end">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-8 w-28 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
