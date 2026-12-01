import { PeriodHeaderSkeleton, PeriodTabsSkeleton } from '@/components/shared/period-skeleton'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function CurriculumSkeleton() {
  return (
    <Card className="flex flex-1 flex-col gap-0 py-0">
      <PeriodTabsSkeleton />
      <PeriodHeaderSkeleton />
      {Array.from({ length: 2 }).map((_, index) => (
        <div className="flex flex-col gap-1.5 border-b px-4 py-4 last:border-b-0" key={index}>
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-5 w-56 max-w-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-4 w-12" />
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      ))}
    </Card>
  )
}
