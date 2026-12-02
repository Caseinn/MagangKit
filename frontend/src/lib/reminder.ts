import type { ReminderIssue, ReminderResponse, ReminderTone } from '@/types/reminder'

import { isValidTime } from '@/lib/time'

export interface ReminderStatus {
  issues: ReminderIssue[]
  label: string
  tone: ReminderTone
}

const toneLabels: Record<ReminderTone, string> = {
  active: 'Aktif',
  inactive: 'Belum Aktif',
  invalid: 'Perlu Diperbaiki',
}

/**
 * Combines the reminder channels, the clock times, and the scheduler into one
 * verdict, so the screen never claims the reminder is active while any piece it
 * depends on is missing.
 */
export function deriveReminderStatus(reminder: ReminderResponse): ReminderStatus {
  const issues: ReminderIssue[] = []
  const invalid = reminder.times.filter((time) => !isValidTime(time))

  if (reminder.times.length === 0) {
    issues.push({ key: 'times', message: 'Belum ada jam pengingat' })
  } else if (invalid.length > 0) {
    issues.push({ key: 'times', message: `Jam pengingat tidak valid: ${invalid.join(', ')}` })
  }

  if (!reminder.channels.some((channel) => channel.configured && channel.enabled)) {
    issues.push({ key: 'channel', message: 'Belum ada saluran notifikasi yang aktif' })
  }

  if (reminder.scheduler_state !== 'active') {
    issues.push({ key: 'scheduler', message: schedulerMessage(reminder.scheduler_state) })
  }

  const tone = deriveTone(issues)
  return { issues, label: toneLabels[tone], tone }
}

function deriveTone(issues: ReminderIssue[]): ReminderTone {
  if (issues.some((issue) => issue.key === 'times')) {
    return 'invalid'
  }
  return issues.length > 0 ? 'inactive' : 'active'
}

function schedulerMessage(state: ReminderResponse['scheduler_state']): string {
  if (state === 'drift') {
    return 'Jadwal pengingat di sistem berbeda dengan jadwal di pengaturan'
  }
  return 'Pengingat belum terjadwal di sistem'
}
