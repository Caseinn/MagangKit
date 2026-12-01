import { todayIso } from '@/lib/format'

export interface InternshipProgress {
  elapsedDays: number
  percent: number
  totalDays: number
}

const DAY_IN_MS = 86_400_000

/** Returns how far the internship period has run relative to a reference date. */
export function internshipProgress(
  start: string,
  end: string,
  today: string = todayIso(),
): InternshipProgress | null {
  const startDate = new Date(`${start}T00:00:00`)
  const endDate = new Date(`${end}T00:00:00`)
  const todayDate = new Date(`${today}T00:00:00`)
  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    Number.isNaN(todayDate.getTime())
  ) {
    return null
  }

  const totalDays = Math.round((endDate.getTime() - startDate.getTime()) / DAY_IN_MS) + 1
  if (totalDays <= 0) {
    return null
  }

  const rawElapsed = Math.round((todayDate.getTime() - startDate.getTime()) / DAY_IN_MS) + 1
  const elapsedDays = Math.min(Math.max(rawElapsed, 0), totalDays)
  return {
    elapsedDays,
    percent: Math.round((elapsedDays / totalDays) * 100),
    totalDays,
  }
}
