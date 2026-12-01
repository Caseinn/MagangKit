import { toast } from 'sonner'

import type { ReminderResponse } from '@/types/reminder'

import { useAsyncAction } from '@/hooks/use-async-action'
import { updateReminderTimes } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface UpdateReminderTimesState {
  isSaving: boolean
  save: (times: string[]) => Promise<null | ReminderResponse>
}

/** Saves the reminder clock times and reports the outcome as a toast. */
export function useUpdateReminderTimes(
  onUpdated?: (data: ReminderResponse) => void,
): UpdateReminderTimesState {
  const { isPending, run } = useAsyncAction(updateReminderTimes, {
    onError: (error) => toast.error(errorMessage(error, 'Gagal Menyimpan Jadwal')),
    onSuccess: (updated) => {
      toast.success('Jadwal Pengingat Tersimpan')
      onUpdated?.(updated)
    },
  })

  return { isSaving: isPending, save: run }
}
