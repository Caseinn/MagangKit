import type { MonthlyReport } from '@/types/evaluation'

import { humanizeEnum } from '@/lib/format'

export interface ReportTone {
  className: string
  label: string
}

const stateTones: Record<string, ReportTone> = {
  COMPLETED: { className: 'bg-emerald-50 text-emerald-600', label: 'Evaluasi Selesai' },
  IN_PROGRESS: { className: 'bg-sky-50 text-sky-600', label: 'Evaluasi Berjalan' },
}

export interface GradeLevel {
  className: string
  label: string
  short: string
  value: string
}

/** Returns the Indonesian label and tint for a monthly report state. */
export function reportStateTone(state: null | string): ReportTone {
  if (!state) {
    return { className: 'bg-muted text-muted-foreground', label: 'Belum Dievaluasi' }
  }
  return (
    stateTones[state] ?? {
      className: 'bg-muted text-muted-foreground',
      label: humanizeEnum(state),
    }
  )
}

export const gradeScale: GradeLevel[] = [
  {
    className: 'bg-emerald-50 text-emerald-600',
    label: 'Sangat Baik',
    short: 'SB',
    value: 'EXCELLENT',
  },
  { className: 'bg-sky-50 text-sky-600', label: 'Baik', short: 'B', value: 'GOOD' },
  { className: 'bg-amber-50 text-amber-600', label: 'Cukup', short: 'C', value: 'SATISFACTORY' },
  { className: 'bg-red-50 text-red-600', label: 'Kurang', short: 'K', value: 'POOR' },
]

export interface AspectItem {
  key: string
  label: string
  number: number
}

/** Returns the scale level a mentor grade maps to, or ``null`` when unknown. */
export function gradeLevel(grade: string): GradeLevel | null {
  return gradeScale.find((level) => level.value === grade.toUpperCase()) ?? null
}

export const reportAspects: AspectItem[] = [
  { key: 'attendance_discipline', label: 'Kehadiran Dan Disiplin', number: 1 },
  { key: 'attitude', label: 'Sikap Dan Perilaku', number: 2 },
  { key: 'communication', label: 'Kemampuan Komunikasi', number: 3 },
  { key: 'initiative_responsibility', label: 'Inisiatif Dan Tanggung Jawab', number: 4 },
  { key: 'adaptability', label: 'Kemampuan Adaptasi', number: 5 },
  { key: 'technical_knowledge', label: 'Pengetahuan Teknis', number: 6 },
  { key: 'productivity', label: 'Produktivitas Dan Ketepatan Waktu', number: 7 },
  { key: 'teamwork', label: 'Kerja Sama Tim', number: 8 },
]

export interface GradedAspect extends AspectItem {
  grade: string
}

/** Returns the reports oldest to newest, matching the Kurikulum period order. */
export function chronologicalReports(reports: MonthlyReport[]): MonthlyReport[] {
  return [...reports].sort((left, right) => left.start_date.localeCompare(right.start_date))
}

/** Returns the most recent period start so the latest evaluation opens first. */
export function latestReportStart(reports: MonthlyReport[]): string {
  const ordered = chronologicalReports(reports)
  return ordered[ordered.length - 1].start_date
}

/** Returns every aspect a mentor graded, in the Panel's canonical order. */
export function orderedGrades(grades: Record<string, string>): GradedAspect[] {
  return reportAspects
    .filter((aspect) => grades[aspect.key])
    .map((aspect) => ({ ...aspect, grade: grades[aspect.key] }))
}
