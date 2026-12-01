import type { CurriculumPeriod } from '@/types/curriculum'

import { humanizeEnum } from '@/lib/format'

export interface CurriculumTone {
  className: string
  label: string
}

const materialTones: Record<string, CurriculumTone> = {
  assignment: { className: 'bg-violet-50 text-violet-600', label: 'Tugas' },
  practice: { className: 'bg-sky-50 text-sky-600', label: 'Praktik' },
  theory: { className: 'bg-amber-50 text-amber-600', label: 'Teori' },
}

/** Returns the start date of the period that covers a date, matching the engine fallback. */
export function findCurrentPeriodStart(periods: CurriculumPeriod[], today: string): null | string {
  if (periods.length === 0) {
    return null
  }
  const containing = periods.find(
    (period) => period.start_date <= today && today <= period.end_date,
  )
  if (containing) {
    return containing.start_date
  }
  const upcoming = periods
    .filter((period) => period.start_date > today)
    .sort((left, right) => left.start_date.localeCompare(right.start_date))
  if (upcoming.length > 0) {
    return upcoming[0].start_date
  }
  return periods[periods.length - 1].start_date
}

/** Returns a duration label such as ``1–14 Hari``, or an empty string when unset. */
export function formatDuration(min: null | number, max: null | number): string {
  if (min && max && min !== max) {
    return `${min}\u2013${max} Hari`
  }
  if (max || min) {
    return `${max ?? min} Hari`
  }
  return ''
}

/** Returns the label and tint for a curriculum material type. */
export function materialTypeTone(type: string): CurriculumTone {
  return (
    materialTones[type.toLowerCase()] ?? {
      className: 'bg-muted text-muted-foreground',
      label: humanizeEnum(type) || 'Materi',
    }
  )
}
