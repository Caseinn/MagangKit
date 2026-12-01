import { SealCheckIcon, ShieldWarningIcon, WarningIcon } from '@phosphor-icons/react'

import type { AbsenAutomationResponse } from '@/types/attendance-automation'

import { schedulerActions } from '@/components/shared/status-actions'
import { StatusAlert, type StatusAlertLook } from '@/components/shared/status-alert'
import { deriveAbsenStatus } from '@/lib/attendance-automation'

interface AbsenStatusCardProps {
  automation: AbsenAutomationResponse
  isToggling: boolean
  onOpenSettings: () => void
  onToggleScheduler: (enabled: boolean) => void
}

const looks: Record<'active' | 'inactive' | 'invalid', StatusAlertLook> = {
  active: {
    alertTone: 'active',
    heading: 'Absen Otomatis',
    icon: SealCheckIcon,
    panelClassName: '',
    tileClassName: 'bg-emerald-50 text-emerald-600',
  },
  inactive: {
    alertTone: 'attention',
    heading: 'Absen Otomatis Perlu Perhatian',
    icon: WarningIcon,
    panelClassName: 'border-amber-200 bg-amber-50/60',
    tileClassName: 'bg-amber-100 text-amber-600',
  },
  invalid: {
    alertTone: 'blocked',
    heading: 'Absen Otomatis Perlu Diperbaiki',
    icon: ShieldWarningIcon,
    panelClassName: 'border-red-200 bg-red-50/60',
    tileClassName: 'bg-red-100 text-red-600',
  },
}

export function AbsenStatusCard({
  automation,
  isToggling,
  onOpenSettings,
  onToggleScheduler,
}: AbsenStatusCardProps) {
  const status = deriveAbsenStatus(automation)
  const look = looks[status.tone]
  const schedule = automation.clock_in_time ? ` ${automation.clock_in_time}` : ' Belum Diatur'
  const schedulerOnly = status.blockingIssues.length === 0 && status.warnings.length > 0

  const actions = schedulerActions({
    isToggling,
    onOpenSettings,
    onToggleScheduler,
    schedulerOnly,
    tone: look.alertTone,
  })

  return (
    <StatusAlert
      actions={actions}
      compactText={
        automation.clock_in_time
          ? `${automation.clock_in_time} \u00b7 ${status.label}`
          : status.label
      }
      description={
        schedulerOnly
          ? 'Aktifkan penjadwalan agar absen terkirim otomatis sesuai jam di bawah'
          : status.tone === 'invalid'
            ? 'Absen otomatis tidak akan terkirim sampai semua diperbaiki'
            : 'Absen otomatis berjalan sesuai jadwal'
      }
      heading={look.heading}
      icon={look.icon}
      issues={status.issues}
      panelClassName={look.panelClassName}
      tileClassName={look.tileClassName}
      title={`Absen Otomatis${schedule}`}
      tone={look.alertTone}
    />
  )
}
