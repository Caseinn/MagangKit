import type { TelegramConfig } from '@/types/settings'

import { type AsyncData, useAsyncData } from '@/hooks/use-async-data'
import { fetchTelegramConfig } from '@/lib/api-client'

/** Loads the Telegram bot settings shown on the Pengaturan screen. */
export function useSettings(): AsyncData<TelegramConfig> {
  return useAsyncData(fetchTelegramConfig, 'Gagal Memuat Pengaturan')
}
