import type { Icon } from '@phosphor-icons/react'

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export interface StatCardItem {
  icon: Icon
  label: string
  note: string
  tileClassName: string
  value: null | number
}

interface StatCardsProps {
  items: StatCardItem[]
}

/** Renders a responsive grid of metric cards, showing a skeleton when a value is pending. */
export function StatCards({ items }: StatCardsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <Card className="flex-row items-center gap-3 px-3.5 py-3" key={item.label}>
          <div
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-lg',
              item.tileClassName,
            )}
          >
            <item.icon className="size-4.5" weight="bold" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium">{item.label}</span>
            <span className="truncate text-xs text-muted-foreground">{item.note}</span>
          </div>
          {item.value === null ? (
            <Skeleton className="h-8 w-10" />
          ) : (
            <span className="text-2xl font-semibold tabular-nums">{item.value}</span>
          )}
        </Card>
      ))}
    </div>
  )
}
