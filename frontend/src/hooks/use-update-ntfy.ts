import { toast } from 'sonner'

import type { NtfyConfig, NtfyInput } from '@/types/settings'

import { useAsyncAction } from '@/hooks/use-async-action'
import { clearNtfyConfig, saveNtfyConfig } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface UpdateNtfyState {
  clear: () => Promise<NtfyConfig | null>
  isClearing: boolean
  isSaving: boolean
  save: (input: NtfyInput) => Promise<NtfyConfig | null>
}

/** Saves or removes the ntfy settings and reports the outcome as a toast. */
export function useUpdateNtfy(onUpdated?: (data: NtfyConfig) => void): UpdateNtfyState {
  const saveAction = useAsyncAction(saveNtfyConfig, {
    onError: (error) => toast.error(errorMessage(error, 'Gagal Menyimpan ntfy')),
    onSuccess: (updated) => {
      toast.success('Pengaturan ntfy Tersimpan')
      onUpdated?.(updated)
    },
  })
  const clearAction = useAsyncAction(clearNtfyConfig, {
    onError: (error) => toast.error(errorMessage(error, 'Gagal Menghapus ntfy')),
    onSuccess: (updated) => {
      toast.success('Pengaturan ntfy Dihapus')
      onUpdated?.(updated)
    },
  })

  return {
    clear: clearAction.run,
    isClearing: clearAction.isPending,
    isSaving: saveAction.isPending,
    save: saveAction.run,
  }
}
