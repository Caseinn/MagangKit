import type { SchedulerState } from '@/types/dashboard'

import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

interface SchedulerSwitchProps {
  ariaLabel: string
  disabled: boolean
  onToggle: (enabled: boolean) => void
  state: SchedulerState
}

const stateLabel: Record<SchedulerState, string> = {
  active: 'Aktif',
  drift: 'Jadwal Berbeda',
  missing: 'Nonaktif',
}

const stateTone: Record<SchedulerState, string> = {
  active: 'bg-emerald-100 text-emerald-600',
  drift: 'bg-amber-100 text-amber-600',
  missing: 'bg-muted text-muted-foreground',
}

/** Shows the OS schedule state and lets the user register or remove the task. */
export function SchedulerSwitch({ ariaLabel, disabled, onToggle, state }: SchedulerSwitchProps) {
  return (
    <div className="flex items-center gap-2">
      <Badge className={cn('border-transparent', stateTone[state])}>{stateLabel[state]}</Badge>
      <Switch
        aria-label={ariaLabel}
        checked={state === 'active'}
        className="[&_[data-slot=switch-thumb]]:bg-white"
        disabled={disabled}
        onCheckedChange={onToggle}
      />
    </div>
  )
}
