import type { CalendarResponse } from '@/types/history'

import { type AsyncData, useAsyncData } from '@/hooks/use-async-data'
import { fetchCalendar } from '@/lib/api-client'

/** Loads the attendance calendar covering every internship period. */
export function useCalendar(): AsyncData<CalendarResponse> {
  return useAsyncData(fetchCalendar, 'Gagal Memuat Riwayat')
}
