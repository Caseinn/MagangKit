import { Badge } from '@/components/ui/badge'
import { formatDateRange, formatMonthYear } from '@/lib/format'
import { cn } from '@/lib/utils'

interface PeriodReportHeaderProps {
  badgeClassName: string
  badgeLabel: string
  endDate: string
  startDate: string
}

/** Shows a period's month, date range, and state badge above its report. */
export function PeriodReportHeader({
  badgeClassName,
  badgeLabel,
  endDate,
  startDate,
}: PeriodReportHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
      <div className="flex flex-col">
        <span className="text-sm font-medium">{formatMonthYear(startDate)}</span>
        <span className="text-xs text-muted-foreground">{formatDateRange(startDate, endDate)}</span>
      </div>
      <Badge className={cn('border-transparent', badgeClassName)}>{badgeLabel}</Badge>
    </div>
  )
}
