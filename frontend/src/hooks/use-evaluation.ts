import type { MonthlyReport } from '@/types/evaluation'

import { type AsyncData, useAsyncData } from '@/hooks/use-async-data'
import { fetchEvaluation } from '@/lib/api-client'

/** Loads the monthly mentor evaluations, newest first. */
export function useEvaluation(): AsyncData<MonthlyReport[]> {
  return useAsyncData(fetchEvaluation, 'Gagal Memuat Evaluasi')
}
