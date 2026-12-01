import type { StatusAlertAction, StatusAlertTone } from '@/components/shared/status-alert'

interface SchedulerActionsOptions {
  isToggling: boolean
  onOpenSettings: () => void
  onToggleScheduler: (enabled: boolean) => void
  schedulerOnly: boolean
  tone: StatusAlertTone
}

/** Returns the activate or repair action a scheduler-backed automation needs. */
export function schedulerActions({
  isToggling,
  onOpenSettings,
  onToggleScheduler,
  schedulerOnly,
  tone,
}: SchedulerActionsOptions): StatusAlertAction[] {
  if (schedulerOnly) {
    return [{ disabled: isToggling, label: 'Aktifkan', onClick: () => onToggleScheduler(true) }]
  }
  if (tone !== 'active') {
    return [{ label: 'Perbaiki', onClick: onOpenSettings }]
  }
  return []
}
