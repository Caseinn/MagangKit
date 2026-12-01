import type { HistoryPeriodView } from '@/hooks/use-history-panel'
import type { AttendanceCounts } from '@/lib/history'
import type { CalendarDay } from '@/types/history'

import { HistoryCalendar } from '@/components/history/history-calendar'
import { HistoryDayDetail } from '@/components/history/history-day-detail'
import { Legend } from '@/components/history/history-legend'
import { HistoryManualForm } from '@/components/history/history-manual-form'
import { PeriodTabsList } from '@/components/shared/period-tabs-list'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent } from '@/components/ui/tabs'
import { formatDateRange } from '@/lib/format'
import { cn } from '@/lib/utils'

interface HistoryPanelProps {
  periods: HistoryPeriodView[]
  select: (day: CalendarDay) => void
  selected: CalendarDay | null
  selectedIsEditable: boolean
  selectPeriod: (startDate: string) => void
  startDate: string
  submitted: () => void
  today: string
}

export function HistoryPanel({
  periods,
  select,
  selected,
  selectedIsEditable,
  selectPeriod,
  startDate,
  submitted,
  today,
}: HistoryPanelProps) {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <Card className="gap-0 py-0">
        <Tabs className="flex flex-col gap-0" onValueChange={selectPeriod} value={startDate}>
          <PeriodTabsList
            className="grid grid-cols-3 sm:grid-cols-6"
            items={periods.map(({ period }) => ({
              label: `Bulan ${period.month_number}`,
              value: period.start_date,
            }))}
          />

          {periods.map(({ counts, period, rows }) => (
            <TabsContent
              className="flex flex-col"
              key={period.start_date}
              value={period.start_date}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
                <span className="text-xs text-muted-foreground">
                  {formatDateRange(period.start_date, period.end_date)}
                </span>
                <PeriodCounts counts={counts} />
              </div>
              <div className="flex flex-col gap-3 p-4">
                <HistoryCalendar
                  endDate={period.end_date}
                  onSelect={select}
                  rows={rows}
                  startDate={period.start_date}
                  today={today}
                />
                <Legend />
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </Card>

      {selected &&
        (selectedIsEditable ? (
          <HistoryManualForm date={selected.date} onSubmitted={submitted} />
        ) : (
          <HistoryDayDetail day={selected} />
        ))}
    </div>
  )
}

function PeriodCounts({ counts }: { counts: AttendanceCounts }) {
  const items = [
    { className: 'text-emerald-600', key: 'present', label: 'Hadir' },
    { className: 'text-amber-600', key: 'leave', label: 'Izin' },
    { className: 'text-red-600', key: 'absent', label: 'Tidak Hadir' },
  ] as const

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      {items.map((item) => (
        <span className="text-muted-foreground" key={item.key}>
          {item.label}{' '}
          <span className={cn('font-semibold tabular-nums', item.className)}>
            {counts[item.key]}
          </span>
        </span>
      ))}
    </div>
  )
}
