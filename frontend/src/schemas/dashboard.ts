import { z } from 'zod'

import { IsoDate } from '@/schemas/primitives'

export const AttendanceState = z.enum([
  'absent',
  'future',
  'holiday',
  'leave',
  'not_yet',
  'off_day',
  'present',
])

export const DailyActivity = z.object({
  approval: z.string(),
  clock_in: z.string().nullable(),
  created_at: z.string().nullable(),
  date: IsoDate,
  holiday: z.string().nullable(),
  leave_reason: z.string().nullable(),
  state: AttendanceState,
})

export const AttendanceSummary = z.object({
  absent_days: z.number(),
  end_date: IsoDate,
  holiday_days: z.number(),
  leave_days: z.number(),
  month_number: z.number(),
  off_days: z.number(),
  present_days: z.number(),
  start_date: IsoDate,
  total_days: z.number(),
})

export const TodayStatus = z.object({
  can_absen: z.boolean(),
  created_at: z.string().nullable(),
  date: IsoDate,
  skip_reason: z.string().nullable(),
  state: AttendanceState,
})

export const PendingApproval = z.object({
  count: z.number(),
  earliest_date: z.string().nullable(),
})

export const SchedulerState = z.enum(['active', 'drift', 'missing'])

export const ReadinessIssueKey = z.enum([
  'credentials',
  'daily_log',
  'reminder_times',
  'scheduler',
  'telegram',
])

export const ReadinessIssue = z.object({
  key: ReadinessIssueKey,
  message: z.string(),
})

export const ReadinessReport = z.object({
  issues: z.array(ReadinessIssue),
  ready: z.boolean(),
})

export const AutomationHealth = z.object({
  clock_in_time: z.string().nullable(),
  readiness: ReadinessReport,
  scheduler_state: SchedulerState,
})

export const DashboardResponse = z.object({
  clock_in_time: z.string(),
  pending: PendingApproval,
  readiness: ReadinessReport,
  recent: z.array(DailyActivity),
  scheduler_state: SchedulerState,
  summary: AttendanceSummary,
  today: TodayStatus,
})
