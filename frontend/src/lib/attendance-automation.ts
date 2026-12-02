import type {
  AbsenAutomationResponse,
  AbsenIssue,
  AbsenRunStatus,
  DailyLogDefaults,
} from '@/types/attendance-automation'

import { DAILY_LOG_MIN_LENGTH, DailyLogField } from '@/schemas/attendance-automation'

export interface AbsenStatus {
  blockingIssues: AbsenIssue[]
  issues: AbsenIssue[]
  label: string
  tone: AbsenTone
  warnings: AbsenIssue[]
}

export type AbsenTone = 'active' | 'inactive' | 'invalid'

const toneLabels: Record<AbsenTone, string> = {
  active: 'Aktif',
  inactive: 'Perlu Perhatian',
  invalid: 'Perlu Diperbaiki',
}

const runLabels: Record<AbsenRunStatus, string> = {
  failed: 'Gagal',
  never: 'Belum Pernah',
  sent: 'Terkirim',
  skipped: 'Dilewati',
}

export interface AbsenRunTone {
  className: string
  label: string
}

/**
 * Combines the setup report, the scheduler state, and the clock-in time into
 * one verdict, so the screen never claims attendance is automated while any
 * piece it depends on is missing.
 */
export function deriveAbsenStatus(automation: AbsenAutomationResponse): AbsenStatus {
  const issues = [...automation.issues]

  if (!automation.clock_in_time) {
    issues.push({ key: 'missing_time', message: 'Jam absen otomatis belum diatur' })
  }

  if (automation.scheduler_state !== 'active') {
    issues.push({
      key: 'scheduler',
      message: schedulerMessage(automation.scheduler_state),
    })
  }

  const blockingIssues = issues.filter((issue) => issue.key !== 'scheduler')
  const warnings = issues.filter((issue) => issue.key === 'scheduler')

  let tone: AbsenTone = 'active'
  if (blockingIssues.length > 0) {
    tone = 'invalid'
  } else if (warnings.length > 0) {
    tone = 'inactive'
  }

  return { blockingIssues, issues, label: toneLabels[tone], tone, warnings }
}

/** Minimum length, in characters, for every daily log field. */
export { DAILY_LOG_MIN_LENGTH }

/** Every daily log field the portal expects, in display order. */
const DAILY_LOG_KEYS: (keyof DailyLogDefaults)[] = ['activity_log', 'lesson_learned', 'obstacles']

const DAILY_LOG_LABELS: Record<keyof DailyLogDefaults, string> = {
  activity_log: 'Uraian aktivitas',
  lesson_learned: 'Pembelajaran',
  obstacles: 'Kendala yang Dialami',
}

/** Reports whether every daily log field meets the minimum length. */
export function isDailyLogComplete(texts: DailyLogDefaults): boolean {
  return DAILY_LOG_KEYS.every((key) => isValidDailyLogField(texts[key]))
}

/** Reports whether a daily log field meets the minimum length the portal expects. */
export function isValidDailyLogField(value: string): boolean {
  return DailyLogField.safeParse(value).success
}

/** Returns the Indonesian label and tint for the last automatic run. */
export function lastRunTone(status: AbsenRunStatus): AbsenRunTone {
  if (status === 'sent') {
    return { className: 'bg-emerald-50 text-emerald-600', label: runLabels[status] }
  }
  if (status === 'failed') {
    return { className: 'bg-red-50 text-red-600', label: runLabels[status] }
  }
  return { className: 'bg-muted text-muted-foreground', label: runLabels[status] }
}

/** Returns one label per daily log field that is still too short. */
export function missingDailyLogLabels(texts: DailyLogDefaults): string[] {
  return DAILY_LOG_KEYS.flatMap((key) =>
    isValidDailyLogField(texts[key]) ? [] : [DAILY_LOG_LABELS[key]],
  )
}

function schedulerMessage(state: AbsenAutomationResponse['scheduler_state']): string {
  if (state === 'drift') {
    return 'Jam absen di sistem berbeda dengan jam absen di pengaturan'
  }
  return 'Absen otomatis belum terjadwal di sistem'
}
