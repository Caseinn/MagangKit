import { toast } from 'sonner'

import type { SchedulerState } from '@/types/dashboard'

import { useAsyncAction } from '@/hooks/use-async-action'
import { setSchedulerEnabled } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface SchedulerToggleState {
  isToggling: boolean
  toggle: (enabled: boolean) => Promise<null | SchedulerState>
}

/** Registers or removes the OS attendance task and reports the outcome as a toast. */
export function useSchedulerToggle(onToggled?: () => void): SchedulerToggleState {
  const { isPending, run } = useAsyncAction(setSchedulerEnabled, {
    onError: (error) => toast.error(errorMessage(error, 'Gagal Mengubah Penjadwalan')),
    onSuccess: (_state, enabled) => {
      toast.success(enabled ? 'Penjadwalan Diaktifkan' : 'Penjadwalan Dimatikan')
      onToggled?.()
    },
  })

  return { isToggling: isPending, toggle: run }
}
