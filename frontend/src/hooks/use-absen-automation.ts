import type { AbsenAutomationResponse } from '@/types/attendance-automation'

import { type AsyncData, useAsyncData } from '@/hooks/use-async-data'
import { fetchAbsenAutomation } from '@/lib/api-client'

/** Loads the automatic attendance setup, daily log defaults, and today's state. */
export function useAbsenAutomation(): AsyncData<AbsenAutomationResponse> {
  return useAsyncData(fetchAbsenAutomation, 'Gagal Memuat Absen Otomatis')
}
