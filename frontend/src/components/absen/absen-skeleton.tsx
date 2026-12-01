import { StatusAlertSkeleton } from '@/components/shared/status-alert'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function AbsenSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-3">
      <StatusAlertSkeleton />

      <Card className="gap-0 py-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
          <Skeleton className="h-4 w-40" />
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-6 w-28 rounded-md" />
            <Skeleton className="h-6 w-16 rounded-md" />
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t px-4 py-3">
          <Skeleton className="h-7 w-40 rounded-md" />
          <Skeleton className="h-3.5 w-64 max-w-full" />
        </div>
      </Card>

      <Card className="gap-0 py-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-56 max-w-full" />
          </div>
          <Skeleton className="h-6 w-16 rounded-md" />
        </div>
        <div className="flex flex-col gap-3 border-t px-4 py-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div className="flex flex-col gap-1.5" key={index}>
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-10" />
              </div>
              <Skeleton className="h-16 w-full rounded-md" />
            </div>
          ))}
        </div>
      </Card>

      <Card className="flex-row flex-wrap items-center gap-3 px-4 py-2.5">
        <Skeleton className="size-7 shrink-0 rounded-md" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Skeleton className="h-3.5 w-40 max-w-full" />
          <Skeleton className="h-3 w-56 max-w-full" />
        </div>
        <div className="flex items-center gap-2 max-sm:w-full max-sm:pl-10 sm:gap-3">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-3 w-12" />
        </div>
      </Card>
    </div>
  )
}
