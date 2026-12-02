import { SealCheckIcon, ShieldWarningIcon, WarningIcon } from '@phosphor-icons/react'

import type { AutomationHealth } from '@/types/dashboard'

import {
  type AutomationAlertLook,
  StatusAlert,
  StatusAlertSkeleton,
} from '@/components/shared/status-alert'
import { type AutomationTone, deriveAutomationStatus } from '@/lib/automation'

interface AutomationCardProps {
  automation: AutomationHealth | null
  isLoading: boolean
  onOpenSettings: () => void
}

const toneLooks: Record<AutomationTone, AutomationAlertLook> = {
  active: {
    cardClassName: '',
    heading: 'Absen Otomatis',
    icon: SealCheckIcon,
    tileClassName: 'bg-emerald-50 text-emerald-600',
  },
  attention: {
    cardClassName: 'border-amber-200 bg-amber-50/60',
    heading: 'Absen Otomatis Perlu Perhatian',
    icon: WarningIcon,
    tileClassName: 'bg-amber-100 text-amber-600',
  },
  blocked: {
    cardClassName: 'border-red-200 bg-red-50/60',
    heading: 'Absen Otomatis Perlu Diperbaiki',
    icon: ShieldWarningIcon,
    tileClassName: 'bg-red-100 text-red-600',
  },
}

export function AutomationCard({ automation, isLoading, onOpenSettings }: AutomationCardProps) {
  if (isLoading || !automation) {
    return <StatusAlertSkeleton />
  }

  const status = deriveAutomationStatus(automation)
  const look = toneLooks[status.tone]
  const schedule = automation.clock_in_time ? ` ${automation.clock_in_time}` : ' Belum Diatur'
  const blockedRun = automation.clock_in_time
    ? `Absen ${automation.clock_in_time}`
    : 'Absen otomatis'

  return (
    <StatusAlert
      actions={[{ label: 'Perbaiki', onClick: onOpenSettings }]}
      cardClassName={look.cardClassName}
      compactText={status.label}
      description={`${blockedRun} tidak akan terkirim sampai semua diperbaiki`}
      heading={look.heading}
      icon={look.icon}
      issues={[...status.blockingIssues, ...status.warnings]}
      tileClassName={look.tileClassName}
      title={`Absen Otomatis${schedule}`}
      tone={status.tone}
    />
  )
}
