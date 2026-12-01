import { toast } from 'sonner'

import { useAsyncAction } from '@/hooks/use-async-action'
import { runAbsen } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface RunAbsenState {
  isRunning: boolean
  run: () => Promise<void>
}

/** Runs today's attendance and reports the outcome as a toast. */
export function useRunAbsen(): RunAbsenState {
  const { isPending, run } = useAsyncAction(runAbsen, {
    onError: (error) => toast.error(errorMessage(error, 'Absen Gagal Dikirim')),
    onSuccess: () => toast.success('Absen Berhasil Dikirim'),
  })

  return {
    isRunning: isPending,
    run: async () => {
      await run()
    },
  }
}
