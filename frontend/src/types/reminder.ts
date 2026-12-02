import type { z } from 'zod'

import type {
  ReminderChannelId as ReminderChannelIdSchema,
  ReminderChannel as ReminderChannelSchema,
  ReminderIssueKey as ReminderIssueKeySchema,
  ReminderIssue as ReminderIssueSchema,
  ReminderResponse as ReminderResponseSchema,
  ReminderTone as ReminderToneSchema,
  TestReminderResult as TestReminderResultSchema,
} from '@/schemas/reminder'

export type ReminderChannel = z.infer<typeof ReminderChannelSchema>

export type ReminderChannelId = z.infer<typeof ReminderChannelIdSchema>

export type ReminderIssue = z.infer<typeof ReminderIssueSchema>

export type ReminderIssueKey = z.infer<typeof ReminderIssueKeySchema>

export type ReminderResponse = z.infer<typeof ReminderResponseSchema>

export type ReminderTone = z.infer<typeof ReminderToneSchema>

export type TestReminderResult = z.infer<typeof TestReminderResultSchema>
