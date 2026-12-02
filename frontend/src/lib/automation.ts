import type {
  AutomationHealth,
  ReadinessIssue,
  ReadinessIssueKey,
  SchedulerState,
} from '@/types/dashboard'

export interface AutomationStatus {
  blockingIssues: ReadinessIssue[]
  label: string
  tone: AutomationTone
  warnings: ReadinessIssue[]
}

export type AutomationTone = 'active' | 'attention' | 'blocked'

const BLOCKING_KEYS: ReadinessIssueKey[] = ['credentials', 'daily_log', 'reminder_times']

const toneLabels: Record<AutomationTone, string> = {
  active: 'Aktif',
  attention: 'Perlu Perhatian',
  blocked: 'Perlu Diperbaiki',
}

const schedulerMessages: Record<SchedulerState, string> = {
  active: '',
  drift: 'Jadwal tersimpan di pengaturan berbeda dengan jadwal di sistem',
  missing: 'Belum ada jadwal di sistem',
}

/**
 * Combines the scheduler state and the setup report into one verdict, so the
 * screen never shows "Aktif" next to a warning about the same run.
 */
export function deriveAutomationStatus(automation: AutomationHealth): AutomationStatus {
  const issues = [...automation.readiness.issues]

  if (automation.scheduler_state !== 'active') {
    issues.push({ key: 'scheduler', message: schedulerMessages[automation.scheduler_state] })
  }

  const blockingIssues = issues.filter((issue) => BLOCKING_KEYS.includes(issue.key))
  const warnings = issues.filter((issue) => !BLOCKING_KEYS.includes(issue.key))

  let tone: AutomationTone = 'active'
  if (blockingIssues.length > 0) {
    tone = 'blocked'
  } else if (warnings.length > 0) {
    tone = 'attention'
  }

  return { blockingIssues, label: toneLabels[tone], tone, warnings }
}
