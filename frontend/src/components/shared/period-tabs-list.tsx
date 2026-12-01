import { TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export interface PeriodTabItem {
  label: string
  value: string
}

interface PeriodTabsListProps {
  className?: string
  items: PeriodTabItem[]
}

/** Renders the month selector strip shared by the Perkembangan screens. */
export function PeriodTabsList({ className, items }: PeriodTabsListProps) {
  return (
    <div className="border-b p-3">
      <TabsList
        className={cn(
          'h-auto w-full gap-1 overflow-visible group-data-[orientation=horizontal]/tabs:h-auto',
          className,
        )}
      >
        {items.map((item) => (
          <TabsTrigger
            className="h-8 text-muted-foreground! data-[state=active]:bg-card! data-[state=active]:font-semibold data-[state=active]:text-foreground! data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-border"
            key={item.value}
            value={item.value}
          >
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </div>
  )
}
