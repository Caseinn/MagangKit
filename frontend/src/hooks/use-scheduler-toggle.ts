import { toast } from 'sonner'

import type { SchedulerState } from '@/types/dashboard'

import { useAsyncAction } from '@/hooks/use-async-action'
import { errorMessage } from '@/lib/error'

interface SchedulerToggleState {
  isToggling: boolean
  toggle: (enabled: boolean) => Promise<null | SchedulerState>
}

/** Registers or removes an OS task and reports the outcome as a toast. */
export function useSchedulerToggle(
  setEnabled: (enabled: boolean) => Promise<SchedulerState>,
  onToggled?: (state: SchedulerState) => void,
): SchedulerToggleState {
  const { isPending, run } = useAsyncAction(setEnabled, {
    onError: (error) => toast.error(errorMessage(error, 'Gagal Mengubah Penjadwalan')),
    onSuccess: (state, enabled) => {
      toast.success(enabled ? 'Penjadwalan Diaktifkan' : 'Penjadwalan Dimatikan')
      onToggled?.(state)
    },
  })

  return { isToggling: isPending, toggle: run }
}
