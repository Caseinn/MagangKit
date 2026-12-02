import type { NtfyConfig } from '@/types/settings'

import { type AsyncData, useAsyncData } from '@/hooks/use-async-data'
import { fetchNtfyConfig } from '@/lib/api-client'

/** Loads the ntfy settings shown on the Pengaturan screen. */
export function useNtfy(): AsyncData<NtfyConfig> {
  return useAsyncData(fetchNtfyConfig, 'Gagal Memuat ntfy')
}
