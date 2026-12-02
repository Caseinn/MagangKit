import type { AttendanceCounts } from '@/lib/history'
import type { CalendarDay, CalendarPeriod, CalendarResponse } from '@/types/history'

import { useHistoryView } from '@/hooks/use-history-view'
import { todayIso } from '@/lib/format'
import {
  countAttendanceStates,
  isEditable,
  isSelectable,
  periodContaining,
  rowsInPeriod,
} from '@/lib/history'

export interface HistoryCardState {
  periods: HistoryPeriodView[]
  select: (day: CalendarDay) => void
  selected: CalendarDay | null
  selectedIsEditable: boolean
  selectPeriod: (startDate: string) => void
  startDate: string
  submitted: () => void
  today: string
}

export interface HistoryPeriodView {
  counts: AttendanceCounts
  period: CalendarPeriod
  rows: CalendarDay[]
}

interface useHistoryCardOptions {
  data: CalendarResponse | null
  onSubmitted: () => void
}

/**
 * Resolves the selected Riwayat period and day from the URL and the calendar.
 *
 * The resolved values and callbacks are returned so the screen only renders
 * them; the URL, selection rules, and submission refresh stay here.
 */
export function useHistoryCard({ data, onSubmitted }: useHistoryCardOptions): HistoryCardState {
  const today = todayIso()
  const { day, period, selectDay, selectPeriod } = useHistoryView()

  if (!data) {
    return {
      periods: [],
      select: () => undefined,
      selected: null,
      selectedIsEditable: false,
      selectPeriod,
      startDate: '',
      submitted: () => undefined,
      today,
    }
  }

  const rowsByDate = new Map(data.rows.map((row) => [row.date, row]))
  const fallbackPeriod = periodContaining(data.periods, today, data.active_period)
  const activeStart =
    period && data.periods.some((entry) => entry.start_date === period) ? period : fallbackPeriod
  const activePeriod = data.periods.find((entry) => entry.start_date === activeStart)
  const startDate = activePeriod?.start_date ?? activeStart
  const endDate = activePeriod?.end_date ?? activeStart

  const autoDay = !period && !day ? rowsByDate.get(today) : undefined
  const candidate = day ? rowsByDate.get(day) : autoDay
  const selected =
    candidate &&
    startDate <= candidate.date &&
    candidate.date <= endDate &&
    (day
      ? isSelectable(candidate.state, candidate.date, today)
      : isEditable(candidate.state, candidate.date, today))
      ? candidate
      : null

  return {
    periods: data.periods.map((entry) => {
      const rows = rowsInPeriod(data.rows, entry)
      return { counts: countAttendanceStates(rows), period: entry, rows }
    }),
    select: (value) => {
      if (isSelectable(value.state, value.date, today)) {
        selectDay(value.date)
      }
    },
    selected,
    selectedIsEditable: selected ? isEditable(selected.state, selected.date, today) : false,
    selectPeriod,
    startDate,
    submitted: () => {
      onSubmitted()
      selectDay(selected ? selected.date : null, { replace: true })
    },
    today,
  }
}
