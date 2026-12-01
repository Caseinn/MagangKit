import type { DailyActivity, SchedulerState } from '@/types/dashboard'

export interface AbsenAutomationResponse {
  clock_in_time: null | string
  daily_log: DailyLogDefaults
  issues: AbsenIssue[]
  last_run_at: null | string
  last_run_status: AbsenRunStatus
  next_run_at: null | string
  scheduler_state: SchedulerState
  telegram_configured: boolean
  today: DailyActivity
}

export interface AbsenIssue {
  key: AbsenIssueKey
  message: string
}

export type AbsenIssueKey = 'credentials' | 'daily_log' | 'missing_time' | 'scheduler'

export interface AbsenRunResult {
  date: string
  message: string
  sent: boolean
}

export type AbsenRunStatus = 'failed' | 'never' | 'sent' | 'skipped'

export interface DailyLogDefaults {
  activity_log: string
  lesson_learned: string
  obstacles: string
}

export type ManualAbsenTexts = DailyLogDefaults
