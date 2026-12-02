import { toast } from 'sonner'

import { useAsyncAction } from '@/hooks/use-async-action'
import { runAbsenNow } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface RunAbsenState {
  isRunning: boolean
  run: () => Promise<void>
}

/** Runs today's automatic attendance once and reports the outcome as a toast. */
export function useRunAbsen(): RunAbsenState {
  const { isPending, run } = useAsyncAction(runAbsenNow, {
    onError: (error) => toast.error(errorMessage(error, 'Absen Gagal Dikirim')),
    onSuccess: (result) => {
      if (result.sent) {
        toast.success('Absen Berhasil Dikirim')
      } else if (result.skipped) {
        toast.info(result.message)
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
