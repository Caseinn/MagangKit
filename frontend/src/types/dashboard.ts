export type AttendanceState =
  'absent' | 'future' | 'holiday' | 'leave' | 'not_yet' | 'off_day' | 'present'

export interface AttendanceSummary {
  absent_days: number
  end_date: string
  holiday_days: number
  leave_days: number
  month_number: number
  off_days: number
  present_days: number
  start_date: string
  total_days: number
}

export interface AutomationHealth {
  clock_in_time: null | string
  readiness: ReadinessReport
  scheduler_state: SchedulerState
}

export interface DailyActivity {
  approval: string
  clock_in: null | string
  created_at: null | string
  date: string
  holiday: null | string
  leave_reason: null | string
  state: AttendanceState
}

export interface DashboardResponse {
  clock_in_time: string
  pending: PendingApproval
  readiness: ReadinessReport
  recent: DailyActivity[]
  summary: AttendanceSummary
  today: TodayStatus
}

export interface PendingApproval {
  count: number
  earliest_date: null | string
}

export interface ReadinessIssue {
  key: ReadinessIssueKey
  message: string
}

export type ReadinessIssueKey =
  'credentials' | 'daily_log' | 'reminder_times' | 'scheduler' | 'telegram'

export interface ReadinessReport {
  issues: ReadinessIssue[]
  ready: boolean
}

export type SchedulerState = 'active' | 'drift' | 'missing'

export interface TodayStatus {
  can_absen: boolean
  created_at: null | string
  date: string
  skip_reason: null | string
  state: AttendanceState
}
