import type { AttendanceState, AttendanceSummary } from '@/types/dashboard'

import { formatDateRange, formatShare } from '@/lib/format'

export type AttendanceSummaryKey = 'absent_days' | 'leave_days' | 'present_days' | 'total_days'

export interface AttendanceTone {
  className: string
  label: string
}

const tones: Record<AttendanceState, AttendanceTone> = {
  absent: { className: 'bg-red-50 text-red-600', label: 'Tidak Hadir' },
  future: { className: 'bg-muted text-muted-foreground', label: 'Belum Berjalan' },
  holiday: { className: 'bg-sky-50 text-sky-600', label: 'Libur' },
  leave: { className: 'bg-amber-50 text-amber-600', label: 'Izin' },
  not_yet: { className: 'bg-muted text-muted-foreground', label: 'Belum Absen' },
  off_day: { className: 'bg-muted/40 text-muted-foreground/50', label: 'Libur' },
  present: { className: 'bg-emerald-50 text-emerald-600', label: 'Hadir' },
}

const shortLabels: Record<AttendanceState, string> = {
  absent: 'Tidak Hadir',
  future: '',
  holiday: 'Libur',
  leave: 'Izin',
  not_yet: 'Isi',
  off_day: 'Libur',
  present: 'Hadir',
}

const swatches: Record<AttendanceState, string> = {
  absent: 'bg-red-500',
  future: 'bg-muted-foreground/20',
  holiday: 'bg-sky-500',
  leave: 'bg-amber-500',
  not_yet: 'bg-muted-foreground/20',
  off_day: 'bg-muted-foreground/30',
  present: 'bg-emerald-500',
}

/** Returns the caption under a summary card's value. */
export function attendanceSummaryNote(
  key: AttendanceSummaryKey,
  summary: AttendanceSummary,
): string {
  if (key === 'total_days') {
    return formatDateRange(summary.start_date, summary.end_date)
  }
  return formatShare(summary[key], summary.total_days, 'Total', 'Belum Ada Hari Kerja')
}

/** Returns the solid colour used for a legend swatch, matching the cell's hue. */
export function attendanceSwatch(state: AttendanceState): string {
  return swatches[state]
}

/** Returns the Indonesian label and tint for an attendance state. */
export function attendanceTone(state: AttendanceState): AttendanceTone {
  return tones[state]
}

/**
 * Returns the caption for a recorded day, naming the approval state.
 *
 * A mentor-approved day and a day still waiting for review share the same
 * attendance state, so the caption is the only thing that tells them apart.
 */
export function recordedCaption(state: AttendanceState, approval: string): string {
  if (state !== 'present' && state !== 'leave') {
    return shortLabels[state]
  }
  if (approval === 'APPROVED') {
    return 'Disetujui'
  }
  if (approval === 'SUBMITTED') {
    return 'Menunggu'
  }
  return shortLabels[state]
}
