import type { ReminderResponse } from '@/types/reminder'

import { type AsyncData, useAsyncData } from '@/hooks/use-async-data'
import { fetchReminder } from '@/lib/api-client'

/** Loads the reminder schedule, channel, and last run. */
export function useReminder(): AsyncData<ReminderResponse> {
  return useAsyncData(fetchReminder, 'Gagal Memuat Pengingat')
}
