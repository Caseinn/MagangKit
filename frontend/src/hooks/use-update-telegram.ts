import { toast } from 'sonner'

import type { TelegramConfig, TelegramInput } from '@/types/settings'

import { useAsyncAction } from '@/hooks/use-async-action'
import { clearTelegramConfig, saveTelegramConfig } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface UpdateTelegramState {
  clear: () => Promise<null | TelegramConfig>
  isClearing: boolean
  isSaving: boolean
  save: (input: TelegramInput) => Promise<null | TelegramConfig>
}

/** Saves or removes the Telegram bot settings and reports the outcome as a toast. */
export function useUpdateTelegram(onUpdated?: (data: TelegramConfig) => void): UpdateTelegramState {
  const saveAction = useAsyncAction(saveTelegramConfig, {
    onError: (error) => toast.error(errorMessage(error, 'Gagal Menyimpan Telegram')),
    onSuccess: (updated) => {
      toast.success('Pengaturan Telegram Tersimpan')
      onUpdated?.(updated)
    },
  })
  const clearAction = useAsyncAction(clearTelegramConfig, {
    onError: (error) => toast.error(errorMessage(error, 'Gagal Menghapus Telegram')),
    onSuccess: (updated) => {
      toast.success('Pengaturan Telegram Dihapus')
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
