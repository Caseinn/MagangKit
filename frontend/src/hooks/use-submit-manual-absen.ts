import { toast } from 'sonner'

import type { ManualAbsenTexts } from '@/types/attendance-automation'

import { useAsyncAction } from '@/hooks/use-async-action'
import { submitManualAbsen } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface SubmitManualAbsenState {
  isSubmitting: boolean
  submit: (texts: ManualAbsenTexts) => Promise<boolean>
}

/** Sends a manual attendance and reports the outcome as a toast. */
export function useSubmitManualAbsen(): SubmitManualAbsenState {
  const { isPending, run } = useAsyncAction(
    async (texts: ManualAbsenTexts) => {
      await submitManualAbsen(texts)
      return true
    },
    {
      onError: (error) => toast.error(errorMessage(error, 'Absen Gagal Dikirim')),
      onSuccess: () => toast.success('Absen Berhasil Dikirim'),
    },
  )

  return {
    isSubmitting: isPending,
    submit: async (texts) => (await run(texts)) === true,
  }
}
