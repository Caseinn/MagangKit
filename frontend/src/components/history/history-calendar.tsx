import type { KeyboardEvent } from 'react'

import type { CalendarCell } from '@/lib/history'
import type { CalendarDay } from '@/types/history'

import { useHistoryCalendar } from '@/hooks/use-history-calendar'
import { calendarCellLabel, describeCalendarCell } from '@/lib/history'
import { cn } from '@/lib/utils'

const weekdayLabels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

interface DayCellProps {
  cell: CalendarCell
  isFocused: boolean
  onFocus: () => void
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void
  onSelect: (day: CalendarDay) => void
  today: string
}

interface HistoryCalendarProps {
  endDate: string
  onSelect: (day: CalendarDay) => void
  rows: CalendarDay[]
  startDate: string
  today: string
}

export function HistoryCalendar({
  endDate,
  onSelect,
  rows,
  startDate,
  today,
}: HistoryCalendarProps) {
  const { focusDate, gridRef, handleKeyDown, indexOfDate, setFocusDate, weeks } =
    useHistoryCalendar({
      endDate,
      rows,
      startDate,
      today,
    })

  return (
    <div
      aria-label="Kalender Kehadiran"
      className="flex flex-col gap-1.5"
      ref={gridRef}
      role="grid"
    >
      <div className="grid grid-cols-7 gap-1.5" role="row">
        {weekdayLabels.map((label) => (
          <div
            className="text-center text-[0.7rem] font-medium text-muted-foreground"
            key={label}
            role="columnheader"
          >
            {label}
          </div>
        ))}
      </div>

      {weeks.map((week, weekIndex) => (
        <div className="grid grid-cols-7 gap-1.5" key={weekIndex} role="row">
          {week.cells.map((cell, cellIndex) => {
            if (!cell) {
              return <div key={`blank-${cellIndex}`} role="gridcell" />
            }
            const index = indexOfDate.get(cell.date) ?? 0
            return (
              <DayCell
                cell={cell}
                isFocused={cell.date === focusDate}
                key={cell.date}
                onFocus={() => setFocusDate(cell.date)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                onSelect={onSelect}
                today={today}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}

function DayCell({ cell, isFocused, onFocus, onKeyDown, onSelect, today }: DayCellProps) {
  const { caption, editable, recorded, selectable, state, tinted, tone } = describeCalendarCell(
    cell,
    today,
  )
  const { date, day } = cell

  return (
    <div
      aria-label={calendarCellLabel(cell)}
      aria-selected={recorded}
      className={cn(selectable && 'cursor-pointer')}
      onClick={() => (selectable && day ? onSelect(day) : undefined)}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      role="gridcell"
      tabIndex={isFocused ? 0 : -1}
    >
      <div
        className={cn(
          'flex min-h-10 flex-col items-center justify-center gap-0.5 rounded-md border border-transparent px-0.5 py-1 text-sm transition-colors',
          (!state || state === 'future') && 'bg-muted/40 text-muted-foreground/50',
          state === 'off_day' && tone && tone.className,
          state === 'holiday' && tone && cn(tone.className, 'font-medium'),
          tinted && tone && cn(tone.className, recorded && 'font-semibold'),
          editable && 'border-dashed border-primary/60 bg-card',
          selectable && 'cursor-pointer hover:border-foreground/30',
          isFocused && 'ring-2 ring-ring/40',
          date === today && 'ring-2 ring-primary',
        )}
      >
        <span className="tabular-nums">{Number(date.slice(8, 10))}</span>
        <span className="text-center text-[0.6rem] leading-tight opacity-70">
          {caption || '\u00A0'}
        </span>
      </div>
    </div>
  )
}
