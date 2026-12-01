import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Card className="gap-4 p-5">
        <div className="flex flex-wrap items-center gap-4">
          <Skeleton className="size-16 shrink-0 rounded-xl" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-7 w-44 max-w-full" />
            <Skeleton className="h-5 w-60 max-w-full" />
          </div>
          <Skeleton className="h-8 w-24 max-sm:w-full" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="size-4 rounded" />
          <Skeleton className="h-2 min-w-24 flex-1 rounded-full" />
          <Skeleton className="h-5 w-24" />
        </div>
      </Card>

      <Card className="gap-0 overflow-hidden py-0">
        <Section count={4} />
        <Section count={4} />
        <Section count={2} />

        <section className="flex flex-col gap-3 border-b px-4 py-4">
          <div className="flex items-center gap-1.5">
            <Skeleton className="size-3.5 rounded" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="flex items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2.5">
            <Skeleton className="size-5 shrink-0 rounded" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-5 w-28" />
            </div>
            <Skeleton className="h-4 w-24" />
          </div>
        </section>

        <Skeleton className="h-56 rounded-none" />
      </Card>
    </div>
  )
}

function FactGrid({ count }: { count: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-3">
      {Array.from({ length: count }).map((_, row) => (
        <div className="flex flex-col gap-0.5" key={row}>
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-5 w-24" />
        </div>
      ))}
    </div>
  )
}

function Section({ count }: { count: number }) {
  return (
    <section className="flex flex-col gap-3 border-b px-4 py-4">
      <div className="flex items-center gap-1.5">
        <Skeleton className="size-3.5 rounded" />
        <Skeleton className="h-4 w-24" />
      </div>
      <FactGrid count={count} />
    </section>
  )
}
