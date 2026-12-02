import { z } from 'zod'

import { AttendanceState } from '@/schemas/dashboard'
import { IsoDate } from '@/schemas/primitives'

export const CalendarDay = z.object({
  activity_log: z.string().nullable(),
  approval: z.string(),
  clock_in: z.string().nullable(),
  created_at: z.string().nullable(),
  date: IsoDate,
  holiday: z.string().nullable(),
  holiday_scope: z.string().nullable(),
  leave_reason: z.string().nullable(),
  lesson_learned: z.string().nullable(),
  obstacles: z.string().nullable(),
  state: AttendanceState,
})

export const CalendarPeriod = z.object({
  end_date: IsoDate,
  month_number: z.number(),
  start_date: IsoDate,
})

export const CalendarResponse = z.object({
  active_period: IsoDate,
  periods: z.array(CalendarPeriod),
  rows: z.array(CalendarDay),
})
