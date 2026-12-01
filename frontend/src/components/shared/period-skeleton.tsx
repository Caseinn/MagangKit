import { Skeleton } from '@/components/ui/skeleton'

/** Mirrors the period heading above a curriculum or evaluation report. */
export function PeriodHeaderSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
      <div className="flex flex-col gap-0.5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="h-5 w-24 rounded-full" />
    </div>
  )
}

/** Mirrors the month selector strip shared by the Perkembangan screens. */
export function PeriodTabsSkeleton() {
  return (
    <div className="border-b p-3">
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-[3px] sm:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton className="h-8 rounded-md" key={index} />
        ))}
      </div>
    </div>
  )
}
