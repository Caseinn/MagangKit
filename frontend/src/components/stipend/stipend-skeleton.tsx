import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function StipendSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <ReadinessSkeleton />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card className="flex-row items-center gap-3 px-3.5 py-3" key={index}>
            <Skeleton className="size-9 shrink-0 rounded-lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-20" />
            </div>
            <Skeleton className="h-8 w-10" />
          </Card>
        ))}
      </div>

      <Card className="gap-0 py-0">
        <div className="px-4 py-3">
          <Skeleton className="h-4 w-32" />
        </div>
        {Array.from({ length: 3 }).map((_, index) => (
          <div className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0" key={index}>
            <div className="flex min-w-0 flex-1 flex-col">
              <Skeleton className="h-5 w-44 max-w-full" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
            <Skeleton className="h-5 w-24 shrink-0 rounded-full" />
            <Skeleton className="size-4 shrink-0 rounded" />
          </div>
        ))}
      </Card>
    </div>
  )
}

function ReadinessSkeleton() {
  return (
    <Card className="gap-3 p-4">
      <div className="flex items-start gap-3">
        <Skeleton className="size-9 shrink-0 rounded-lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-5 w-40 max-w-full" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <Skeleton className="h-4 w-48 max-w-full" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
      </div>

      <ul className="flex flex-col gap-1.5 pl-12">
        {Array.from({ length: 3 }).map((_, index) => (
          <li className="flex items-start gap-2" key={index}>
            <Skeleton className="mt-px size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3.5 w-full max-w-full" />
          </li>
        ))}
      </ul>
    </Card>
  )
}
