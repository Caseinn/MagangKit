import { toast } from 'sonner'

import { useAsyncAction } from '@/hooks/use-async-action'
import { runAbsenNow } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface RunAbsenNowState {
  isRunning: boolean
  run: () => Promise<void>
}

/** Runs the automatic attendance once and reports the engine's outcome as a toast. */
export function useRunAbsenNow(): RunAbsenNowState {
  const { isPending, run } = useAsyncAction(runAbsenNow, {
    onError: (error) => toast.error(errorMessage(error, 'Absen Gagal Dijalankan')),
    onSuccess: (result) => {
      if (result.sent) {
        toast.success('Absen Terkirim')
      } else {
        toast.error(result.message)
      }
    },
  })

  return {
    isRunning: isPending,
    run: async () => {
      await run()
    },
  }
}
