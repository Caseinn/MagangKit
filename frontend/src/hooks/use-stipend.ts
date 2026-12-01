import type { StipendResponse } from '@/types/stipend'

import { type AsyncData, useAsyncData } from '@/hooks/use-async-data'
import { fetchStipend } from '@/lib/api-client'

/** Loads the allowance claims and the readiness of the next claim. */
export function useStipend(): AsyncData<StipendResponse> {
  return useAsyncData(fetchStipend, 'Gagal Memuat Uang Saku')
}
