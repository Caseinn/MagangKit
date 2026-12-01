import { type KeyboardEvent, useMemo, useRef, useState } from 'react'

import type { CalendarCell } from '@/lib/history'
import type { CalendarDay } from '@/types/history'

import { buildPeriodWeeks } from '@/lib/history'

const KEY_OFFSETS: Record<string, number> = {
  ArrowDown: 7,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
}

interface UseHistoryCalendarOptions {
  endDate: string
  rows: CalendarDay[]
  startDate: string
  today: string
}

/** Lays out the period grid and moves keyboard focus between its cells. */
export function useHistoryCalendar({ endDate, rows, startDate, today }: UseHistoryCalendarOptions) {
  const weeks = useMemo(
    () => buildPeriodWeeks(startDate, endDate, rows),
    [startDate, endDate, rows],
  )
  const flat = useMemo(
    () => weeks.flatMap((week) => week.cells).filter((cell): cell is CalendarCell => Boolean(cell)),
    [weeks],
  )
  const indexOfDate = useMemo(() => new Map(flat.map((cell, index) => [cell.date, index])), [flat])
  const [focusDate, setFocusDate] = useState(today)
  const gridRef = useRef<HTMLDivElement>(null)

  const moveFocus = (fromIndex: number, delta: number) => {
    const next = flat[fromIndex + delta]
    if (!next) {
      return
    }
    setFocusDate(next.date)
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${next.date}"]`)?.focus()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>, index: number) => {
    const delta =
      event.key === 'End' || event.key === 'Home'
        ? event.key === 'End'
          ? flat.length - 1 - index
          : -index
        : KEY_OFFSETS[event.key]

    if (delta === undefined) {
      return
    }
    event.preventDefault()
    moveFocus(index, delta)
  }

  return {
    focusDate,
    gridRef,
    handleKeyDown,
    indexOfDate,
    setFocusDate,
    weeks,
  }
}
