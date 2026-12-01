import { toast } from 'sonner'

import type { AbsenAutomationResponse, DailyLogDefaults } from '@/types/attendance-automation'

import { useAsyncAction } from '@/hooks/use-async-action'
import { updateDailyLogDefaults } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface UpdateDailyLogState {
  isSaving: boolean
  save: (defaults: DailyLogDefaults) => Promise<AbsenAutomationResponse | null>
}

/** Saves the daily log defaults used by the automatic attendance as a toast. */
export function useUpdateDailyLog(
  onUpdated?: (data: AbsenAutomationResponse) => void,
): UpdateDailyLogState {
  const { isPending, run } = useAsyncAction(updateDailyLogDefaults, {
    onError: (error) => toast.error(errorMessage(error, 'Gagal Menyimpan Teks Absen')),
    onSuccess: (updated) => {
      toast.success('Teks Absen Tersimpan')
      onUpdated?.(updated)
    },
  })

  return { isSaving: isPending, save: run }
}
