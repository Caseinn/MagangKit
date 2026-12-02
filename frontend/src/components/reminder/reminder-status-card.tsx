import { BellRingingIcon, SealCheckIcon, ShieldWarningIcon } from '@phosphor-icons/react'

import type { ReminderResponse } from '@/types/reminder'

import { schedulerActions } from '@/components/shared/status-actions'
import { StatusAlert, type StatusAlertLook } from '@/components/shared/status-alert'
import { deriveReminderStatus } from '@/lib/reminder'

interface ReminderStatusCardProps {
  isToggling: boolean
  onOpenSettings: () => void
  onToggleScheduler: (enabled: boolean) => void
  reminder: ReminderResponse
}

const looks: Record<'active' | 'inactive' | 'invalid', StatusAlertLook> = {
  active: {
    alertTone: 'active',
    cardClassName: '',
    heading: 'Pengingat Otomatis',
    icon: SealCheckIcon,
    tileClassName: 'bg-emerald-50 text-emerald-600',
  },
  inactive: {
    alertTone: 'attention',
    cardClassName: 'border-amber-200 bg-amber-50/60',
    heading: 'Pengingat Belum Aktif',
    icon: BellRingingIcon,
    tileClassName: 'bg-amber-100 text-amber-600',
  },
  invalid: {
    alertTone: 'blocked',
    cardClassName: 'border-red-200 bg-red-50/60',
    heading: 'Pengingat Perlu Diperbaiki',
    icon: ShieldWarningIcon,
    tileClassName: 'bg-red-100 text-red-600',
  },
}

export function ReminderStatusCard({
  isToggling,
  onOpenSettings,
  onToggleScheduler,
  reminder,
}: ReminderStatusCardProps) {
  const status = deriveReminderStatus(reminder)
  const look = looks[status.tone]
  const times = reminder.times.length > 0 ? reminder.times.join(' & ') : 'Belum Diatur'
  const schedulerOnly =
    status.issues.length > 0 && status.issues.every((issue) => issue.key === 'scheduler')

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
      cardClassName={look.cardClassName}
      compactText={reminder.times.length > 0 ? `${times} \u00b7 ${status.label}` : status.label}
      description={
        schedulerOnly
          ? 'Aktifkan penjadwalan agar pengingat terkirim otomatis sesuai jam di bawah'
          : 'Pengingat tidak akan terkirim sampai semua diperbaiki'
      }
      heading={look.heading}
      icon={look.icon}
      issues={status.issues}
      tileClassName={look.tileClassName}
      title="Pengingat Otomatis"
      tone={look.alertTone}
    />
  )
}
