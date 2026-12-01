import type { AttendanceState } from '@/types/dashboard'
import type { CalendarDay, CalendarPeriod } from '@/types/history'

import { attendanceTone, type AttendanceTone, recordedCaption } from '@/lib/attendance'
import { formatDateLong } from '@/lib/format'

export interface AttendanceCounts {
  absent: number
  leave: number
  present: number
}

export interface CalendarCell {
  date: string
  day: CalendarDay | null
}

export interface CalendarCellView {
  caption: string
  editable: boolean
  recorded: boolean
  selectable: boolean
  state: AttendanceState | null
  tinted: boolean
  tone: AttendanceTone | null
}

export interface CalendarWeek {
  cells: (CalendarCell | null)[]
}

/**
 * Lays a period out as Monday-aligned weeks without splitting it at month bounds.
 *
 * Every day between ``startDate`` and ``endDate`` becomes a cell whether or not
 * the payload has a row for it, so a period with missing data still shows its
 * real shape instead of a grid of holes. Slots that fall outside the period are
 * null; a cell whose day has no payload row carries a null day.
 */
export function buildPeriodWeeks(
  startDate: string,
  endDate: string,
  rows: CalendarDay[],
): CalendarWeek[] {
  const byDate = new Map(rows.map((row) => [row.date, row]))
  const start = new Date(`${startDate}T00:00:00`)
  const end = new Date(`${endDate}T00:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return []
  }

  const weeks: CalendarWeek[] = []
  let current: (CalendarCell | null)[] = []
  const leading = (start.getDay() + 6) % 7
  for (let index = 0; index < leading; index += 1) {
    current.push(null)
  }

  const cursor = new Date(start)
  while (cursor <= end) {
    const date = isoOf(cursor.getFullYear(), cursor.getMonth() + 1, cursor.getDate())
    current.push({ date, day: byDate.get(date) ?? null })
    if (current.length === 7) {
      weeks.push({ cells: current })
      current = []
    }
    cursor.setDate(cursor.getDate() + 1)
  }

  if (current.length > 0) {
    while (current.length < 7) {
      current.push(null)
    }
    weeks.push({ cells: current })
  }

  return weeks
}

/** Returns the accessible label for a calendar cell, including its holiday scope. */
export function calendarCellLabel(cell: CalendarCell): string {
  if (!cell.day) {
    return `${formatDateLong(cell.date)}, Tidak Ada Data`
  }
  const { day } = cell
  const base = `${formatDateLong(cell.date)}, ${attendanceTone(day.state).label}`
  if (day.state === 'holiday' && day.holiday) {
    const scope = day.holiday_scope === 'NATIONAL' ? 'Libur Nasional' : 'Libur Provinsi'
    return `${base}: ${scope} ${day.holiday}`
  }
  return base
}

/** Counts the days that the Riwayat summary strip reports. */
export function countAttendanceStates(rows: CalendarDay[]): AttendanceCounts {
  const counts: AttendanceCounts = { absent: 0, leave: 0, present: 0 }
  for (const row of rows) {
    if (row.state === 'absent' || row.state === 'leave' || row.state === 'present') {
      counts[row.state] += 1
    }
  }
  return counts
}

/** Returns the label, tone, and flags a calendar cell needs to render. */
export function describeCalendarCell(cell: CalendarCell, today: string): CalendarCellView {
  const { date, day } = cell
  const state = day?.state ?? null
  const tinted = state === 'present' || state === 'leave' || state === 'absent'

  return {
    caption: state ? recordedCaption(state, day?.approval ?? '') : '',
    editable: state ? isEditable(state, date, today) : false,
    recorded: state ? isRecorded(state) : false,
    selectable: state ? isSelectable(state, date, today) : false,
    state,
    tinted,
    tone: state ? attendanceTone(state) : null,
  }
}

/** Reports whether a day is the only kind a manual submission can still fill. */
export function isEditable(state: AttendanceState, date: string, today: string): boolean {
  return state === 'not_yet' && date === today
}

/** Reports whether a day already holds a portal record. */
export function isRecorded(state: AttendanceState): boolean {
  return state === 'present' || state === 'leave'
}

/**
 * Reports whether a day may be opened in the detail or form card.
 *
 * Only days that carry something to show stay open: a record, a holiday, or an
 * off day. A day that never received a submission only means something on the
 * day it belongs to, because the portal stamps submissions with server time, so
 * every other unsubmitted day stays closed. Days still ahead have nothing at all
 * behind them and stay closed as well.
 */
export function isSelectable(state: AttendanceState, date: string, today: string): boolean {
  if (state === 'future') {
    return false
  }
  if (state === 'not_yet') {
    return date === today
  }
  return true
}

/** Returns the period start date that contains a given day, or the fallback when none does. */
export function periodContaining(
  periods: { end_date: string; start_date: string }[],
  date: string,
  fallback: string,
): string {
  return (
    periods.find((period) => period.start_date <= date && date <= period.end_date)?.start_date ??
    fallback
  )
}

/** Returns the rows that fall inside a period, oldest first. */
export function rowsInPeriod(rows: CalendarDay[], period: CalendarPeriod): CalendarDay[] {
  return rows
    .filter((row) => period.start_date <= row.date && row.date <= period.end_date)
    .sort((left, right) => left.date.localeCompare(right.date))
}

function isoOf(year: number, month: number, day: number): string {
  const monthText = String(month).padStart(2, '0')
  const dayText = String(day).padStart(2, '0')
  return `${year}-${monthText}-${dayText}`
}
