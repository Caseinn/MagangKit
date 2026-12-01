import { StatusAlertSkeleton } from '@/components/shared/status-alert'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function ReminderSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-3">
      <StatusAlertSkeleton />

      <Card className="gap-0 py-0">
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-6 w-16 rounded-md" />
        </div>
        <div className="flex flex-col gap-3 border-t px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            <Skeleton className="h-7 w-28 rounded-md" />
            <Skeleton className="h-7 w-28 rounded-md" />
            <Skeleton className="h-7 w-20 rounded-md" />
          </div>
          <Skeleton className="h-3.5 w-64" />
        </div>
      </Card>

      <Card className="gap-0 py-0">
        <div className="px-4 py-2.5">
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="flex flex-col divide-y border-t">
          {Array.from({ length: 2 }).map((_, index) => (
            <div className="flex items-center gap-3 px-4 py-2.5" key={index}>
              <Skeleton className="size-8 shrink-0 rounded-lg" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-3 w-52 max-w-full" />
              </div>
              <Skeleton className="h-6 w-14 shrink-0 rounded-md" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
