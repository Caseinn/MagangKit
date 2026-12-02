import { z } from 'zod'

import { SchedulerState } from '@/schemas/dashboard'

export const ReminderChannelId = z.enum(['telegram', 'ntfy', 'windows'])

export const ReminderChannel = z.object({
  configured: z.boolean(),
  detail: z.string(),
  enabled: z.boolean(),
  id: ReminderChannelId,
  label: z.string(),
})

export const ReminderIssueKey = z.enum(['channel', 'scheduler', 'times'])

export const ReminderIssue = z.object({
  key: ReminderIssueKey,
  message: z.string(),
})

export const ReminderResponse = z.object({
  channels: z.array(ReminderChannel),
  last_run_at: z.string().nullable(),
  last_run_sent: z.boolean(),
  next_run_at: z.string().nullable(),
  scheduler_last_result: z.number().nullable(),
  scheduler_last_run_at: z.string().nullable(),
  scheduler_next_run_at: z.string().nullable(),
  scheduler_state: SchedulerState,
  times: z.array(z.string()),
})

export const ReminderTone = z.enum(['active', 'inactive', 'invalid'])

export const TestReminderResult = z.object({
  message: z.string(),
  sent: z.boolean(),
})
