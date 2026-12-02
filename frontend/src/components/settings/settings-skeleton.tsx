import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function SettingsSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-3">
      <Card className="gap-0 py-0">
        <div className="flex items-center gap-2 border-b px-4 py-2.5">
          <Skeleton className="size-4 rounded" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
        <div className="flex flex-col gap-3 border-t px-4 py-3">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-3/4" />
          </div>
          <Skeleton className="h-9 w-full rounded-md" />
        </div>
      </Card>
      <Card className="gap-0 py-0">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Skeleton className="size-4 rounded" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t px-4 py-3">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-4/5" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-9 w-full rounded-md" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-9 w-full rounded-md" />
          </div>
          <div className="flex items-center justify-end gap-2 border-t pt-3">
            <Skeleton className="h-6 w-16 rounded-md" />
            <Skeleton className="h-6 w-20 rounded-md" />
          </div>
        </div>
      </Card>
      <Card className="gap-0 py-0">
        <div className="flex items-center gap-2 border-b px-4 py-2.5">
          <Skeleton className="size-4 rounded" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <div className="flex items-center justify-between gap-3 border-t px-4 py-3">
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-6 w-16 rounded-md" />
        </div>
      </Card>
    </div>
  )
}
