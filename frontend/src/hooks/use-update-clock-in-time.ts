import { toast } from 'sonner'

import type { AbsenAutomationResponse } from '@/types/attendance-automation'

import { useAsyncAction } from '@/hooks/use-async-action'
import { updateClockInTime } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface UpdateClockInTimeState {
  isSaving: boolean
  save: (time: string) => Promise<AbsenAutomationResponse | null>
}

/** Saves the automatic attendance clock-in time and reports the outcome as a toast. */
export function useUpdateClockInTime(
  onUpdated?: (data: AbsenAutomationResponse) => void,
): UpdateClockInTimeState {
  const { isPending, run } = useAsyncAction(updateClockInTime, {
    onError: (error) => toast.error(errorMessage(error, 'Gagal Menyimpan Jam Absen')),
    onSuccess: (updated) => {
      toast.success('Jam Absen Tersimpan')
      onUpdated?.(updated)
    },
  })

  return { isSaving: isPending, save: run }
}
