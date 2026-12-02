import { toast } from 'sonner'

import type { ReminderChannelId, ReminderResponse } from '@/types/reminder'

import { useAsyncAction } from '@/hooks/use-async-action'
import { setReminderChannel } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface ChannelToggleState {
  isToggling: boolean
  toggle: (channelId: ReminderChannelId, enabled: boolean) => Promise<null | ReminderResponse>
}

/** Enables or disables a reminder channel and reports the outcome as a toast. */
export function useChannelToggle(onUpdated?: (data: ReminderResponse) => void): ChannelToggleState {
  const { isPending, run } = useAsyncAction(setReminderChannel, {
    onError: (error) => toast.error(errorMessage(error, 'Gagal Mengubah Saluran')),
    onSuccess: (updated, _channelId, enabled) => {
      toast.success(enabled ? 'Saluran Diaktifkan' : 'Saluran Dinonaktifkan')
      onUpdated?.(updated)
    },
  })

  return { isToggling: isPending, toggle: run }
}
