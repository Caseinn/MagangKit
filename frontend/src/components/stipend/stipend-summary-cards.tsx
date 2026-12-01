import {
  CalendarDotsIcon,
  CheckCircleIcon,
  type Icon,
  TimerIcon,
  WalletIcon,
} from '@phosphor-icons/react'

import type { StipendClaim } from '@/types/stipend'

import { StatCards } from '@/components/shared/stat-cards'
import { formatShare } from '@/lib/format'

interface StipendSummaryCardsProps {
  claims: StipendClaim[]
}

interface SummaryItem {
  icon: Icon
  label: string
  note: (claims: StipendClaim[]) => string
  tileClassName: string
  value: (claims: StipendClaim[]) => number
}

function sum(claims: StipendClaim[], pick: (claim: StipendClaim) => number): number {
  return claims.reduce((total, claim) => total + pick(claim), 0)
}

const summaryItems: SummaryItem[] = [
  {
    icon: CalendarDotsIcon,
    label: 'Total Periode',
    note: () => 'Periode Tercatat',
    tileClassName: 'bg-primary/10 text-primary',
    value: (claims) => claims.length,
  },
  {
    icon: TimerIcon,
    label: 'Hari Kerja',
    note: () => 'Seluruh Periode',
    tileClassName: 'bg-sky-50 text-sky-600',
    value: (claims) => sum(claims, (claim) => claim.total_working_days),
  },
  {
    icon: CheckCircleIcon,
    label: 'Hari Hadir',
    note: (claims) =>
      formatShare(
        sum(claims, (claim) => claim.present_days),
        sum(claims, (claim) => claim.total_working_days),
        'Hari Kerja',
        'Belum Ada Hari Kerja',
      ),
    tileClassName: 'bg-emerald-50 text-emerald-600',
    value: (claims) => sum(claims, (claim) => claim.present_days),
  },
  {
    icon: WalletIcon,
    label: 'Hari Dibayar',
    note: (claims) =>
      formatShare(
        sum(claims, (claim) => claim.payable_days),
        sum(claims, (claim) => claim.total_working_days),
        'Hari Kerja',
        'Belum Ada Hari Kerja',
      ),
    tileClassName: 'bg-amber-50 text-amber-600',
    value: (claims) => sum(claims, (claim) => claim.payable_days),
  },
]

export function StipendSummaryCards({ claims }: StipendSummaryCardsProps) {
  return (
    <StatCards
      items={summaryItems.map((item) => ({
        icon: item.icon,
        label: item.label,
        note: item.note(claims),
        tileClassName: item.tileClassName,
        value: item.value(claims),
      }))}
    />
  )
}
