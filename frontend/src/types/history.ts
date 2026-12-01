import type { AttendanceState } from '@/types/dashboard'

export interface CalendarDay {
  activity_log: null | string
  approval: string
  clock_in: null | string
  created_at: null | string
  date: string
  holiday: null | string
  holiday_scope: null | string
  leave_reason: null | string
  lesson_learned: null | string
  obstacles: null | string
  state: AttendanceState
}

export interface CalendarPeriod {
  end_date: string
  month_number: number
  start_date: string
}

export interface CalendarResponse {
  active_period: string
  periods: CalendarPeriod[]
  rows: CalendarDay[]
}
