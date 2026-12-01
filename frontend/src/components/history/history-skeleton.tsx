import { PeriodTabsSkeleton } from '@/components/shared/period-skeleton'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function HistorySkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <Card className="gap-0 py-0">
        <PeriodTabsSkeleton />

        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-52" />
        </div>

        <div className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-1.5">
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 7 }).map((_, index) => (
                <Skeleton className="mx-auto h-3 w-6" key={index} />
              ))}
            </div>
            {Array.from({ length: 5 }).map((_, week) => (
              <div className="grid grid-cols-7 gap-1.5" key={week}>
                {Array.from({ length: 7 }).map((__, day) => (
                  <Skeleton className="h-10 w-full rounded-md" key={day} />
                ))}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3">
            {['w-8', 'w-6', 'w-16', 'w-32', 'w-28'].map((width) => (
              <span className="flex items-center gap-1.5" key={width}>
                <Skeleton className="size-2.5 shrink-0 rounded-sm" />
                <Skeleton className={`h-4 ${width}`} />
              </span>
            ))}
          </div>
        </div>
      </Card>
    </div>
  )
}
