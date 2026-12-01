import {
  CalendarDotsIcon,
  CheckCircleIcon,
  ClockIcon,
  type Icon,
  XCircleIcon,
} from '@phosphor-icons/react'

import type { AttendanceSummary } from '@/types/dashboard'

import { StatCards } from '@/components/shared/stat-cards'
import { type AttendanceSummaryKey, attendanceSummaryNote } from '@/lib/attendance'

interface AttendanceSummaryCardsProps {
  isLoading: boolean
  summary: AttendanceSummary | null
}

interface SummaryItem {
  icon: Icon
  key: AttendanceSummaryKey
  label: string
  tileClassName: string
}

const summaryItems: SummaryItem[] = [
  {
    icon: CalendarDotsIcon,
    key: 'total_days',
    label: 'Total Hari',
    tileClassName: 'bg-primary/10 text-primary',
  },
  {
    icon: CheckCircleIcon,
    key: 'present_days',
    label: 'Hadir',
    tileClassName: 'bg-emerald-50 text-emerald-600',
  },
  {
    icon: XCircleIcon,
    key: 'absent_days',
    label: 'Tidak Hadir',
    tileClassName: 'bg-red-50 text-red-600',
  },
  {
    icon: ClockIcon,
    key: 'leave_days',
    label: 'Izin',
    tileClassName: 'bg-amber-50 text-amber-600',
  },
]

export function AttendanceSummaryCards({ isLoading, summary }: AttendanceSummaryCardsProps) {
  return (
    <StatCards
      items={summaryItems.map((item) => ({
        ...item,
        note: summary ? attendanceSummaryNote(item.key, summary) : 'Memuat Data',
        value: isLoading || !summary ? null : summary[item.key],
      }))}
    />
  )
}
