import { PeriodHeaderSkeleton, PeriodTabsSkeleton } from '@/components/shared/period-skeleton'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function EvaluationSkeleton() {
  return (
    <Card className="flex flex-1 flex-col gap-0 py-0">
      <PeriodTabsSkeleton />
      <PeriodHeaderSkeleton />

      <div className="grid flex-1 gap-3 p-4 lg:grid-cols-5">
        <div className="flex flex-col lg:col-span-3">
          <section className="flex flex-1 flex-col rounded-lg border">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5">
              <Skeleton className="h-3 w-28" />
              <GradeCells />
            </header>
            <ul className="flex flex-1 flex-col divide-y">
              {Array.from({ length: 8 }).map((_, index) => (
                <li
                  className="flex flex-1 items-center justify-between gap-3 px-3.5 py-2"
                  key={index}
                >
                  <Skeleton className="h-4 w-40 max-w-full" />
                  <GradeCells />
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex flex-col gap-3 lg:col-span-2">
          <section className="flex flex-col rounded-lg border">
            <header className="border-b px-3.5 py-2.5">
              <Skeleton className="h-3 w-32" />
            </header>
            <ul className="flex flex-col divide-y">
              {Array.from({ length: 2 }).map((_, index) => (
                <li className="flex items-start justify-between gap-3 px-3.5 py-2.5" key={index}>
                  <Skeleton className="h-4 w-40 max-w-full" />
                  <Skeleton className="size-6 shrink-0 rounded-md" />
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col rounded-lg border">
            <header className="border-b px-3.5 py-2.5">
              <Skeleton className="h-3 w-24" />
            </header>
            <div className="flex gap-2.5 px-3.5 py-3">
              <Skeleton className="mt-0.5 size-4 shrink-0 rounded" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-2/3" />
              </div>
            </div>
          </section>
        </div>
      </div>
    </Card>
  )
}

function GradeCells() {
  return (
    <div className="flex shrink-0 items-center gap-1">
      {Array.from({ length: 4 }).map((_, index) => (
        <Skeleton className="size-6 rounded-md" key={index} />
      ))}
    </div>
  )
}
