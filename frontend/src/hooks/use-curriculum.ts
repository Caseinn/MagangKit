import type { CurriculumResponse } from '@/types/curriculum'

import { type AsyncData, useAsyncData } from '@/hooks/use-async-data'
import { fetchCurriculum } from '@/lib/api-client'

/** Loads the internship curriculum for every period. */
export function useCurriculum(): AsyncData<CurriculumResponse> {
  return useAsyncData(fetchCurriculum, 'Gagal Memuat Kurikulum')
}
