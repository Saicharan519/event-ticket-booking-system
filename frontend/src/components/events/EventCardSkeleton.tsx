export function EventCardSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      <div className="ep-skeleton aspect-[16/10] w-full rounded-lg" />
      <div className="space-y-2">
        <div className="ep-skeleton h-3.5 w-1/3 rounded" />
        <div className="ep-skeleton h-5 w-4/5 rounded" />
        <div className="ep-skeleton h-3.5 w-2/3 rounded" />
        <div className="flex items-center justify-between pt-2">
          <div className="ep-skeleton h-5 w-20 rounded" />
          <div className="ep-skeleton h-8 w-24 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
