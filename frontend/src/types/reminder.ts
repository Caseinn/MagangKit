import type { SchedulerState } from '@/types/dashboard'

export interface ReminderChannel {
  configured: boolean
  detail: string
  id: ReminderChannelId
  label: string
  testable: boolean
}

export type ReminderChannelId = 'telegram' | 'windows'

export interface ReminderIssue {
  key: ReminderIssueKey
  message: string
}

export type ReminderIssueKey = 'channel' | 'scheduler' | 'times'

export interface ReminderResponse {
  channels: ReminderChannel[]
  last_run_at: null | string
  last_run_sent: boolean
  next_run_at: null | string
  scheduler_state: SchedulerState
  times: string[]
}

export type ReminderTone = 'active' | 'inactive' | 'invalid'

export interface TestReminderResult {
  message: string
  sent: boolean
}
