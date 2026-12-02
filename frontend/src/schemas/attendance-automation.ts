import { z } from 'zod'

import { DailyActivity, SchedulerState } from '@/schemas/dashboard'

/** Minimum length, in characters, for every daily log field. */
export const DAILY_LOG_MIN_LENGTH = 100

export const AbsenIssueKey = z.enum(['credentials', 'daily_log', 'missing_time', 'scheduler'])

export const AbsenIssue = z.object({
  key: AbsenIssueKey,
  message: z.string(),
})

export const AbsenRunStatus = z.enum(['failed', 'never', 'sent', 'skipped'])

/** A single daily log text that meets the minimum length the portal expects. */
export const DailyLogField = z
  .string()
  .refine(
    (value) => value.trim().length >= DAILY_LOG_MIN_LENGTH,
    `Minimal ${DAILY_LOG_MIN_LENGTH} karakter`,
  )

export const DailyLogDefaults = z.object({
  activity_log: z.string(),
  lesson_learned: z.string(),
  obstacles: z.string(),
})

/** The daily log text the portal accepts for a manual submission. */
export const DailyLogTexts = z.object({
  activity_log: DailyLogField,
  lesson_learned: DailyLogField,
  obstacles: DailyLogField,
})

export const AbsenAutomationResponse = z.object({
  clock_in_time: z.string().nullable(),
  daily_log: DailyLogDefaults,
  issues: z.array(AbsenIssue),
  last_run_at: z.string().nullable(),
  last_run_status: AbsenRunStatus,
  next_run_at: z.string().nullable(),
  scheduler_last_result: z.number().nullable(),
  scheduler_last_run_at: z.string().nullable(),
  scheduler_next_run_at: z.string().nullable(),
  scheduler_state: SchedulerState,
  today: DailyActivity,
})

export const AbsenRunResult = z.object({
  date: z.string(),
  message: z.string(),
  sent: z.boolean(),
  skipped: z.boolean(),
})
