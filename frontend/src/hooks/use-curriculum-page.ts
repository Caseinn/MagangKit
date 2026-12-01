import type { CurriculumPeriod } from '@/types/curriculum'

import { useCurriculum } from '@/hooks/use-curriculum'
import { findCurrentPeriodStart } from '@/lib/curriculum'
import { todayIso } from '@/lib/format'

interface CurriculumPageState {
  defaultPeriodStart: string
  error: null | string
  isLoading: boolean
  periods: CurriculumPeriod[]
}

/** Loads the curriculum and picks the period that should open first. */
export function useCurriculumPage(): CurriculumPageState {
  const { data, error, isLoading } = useCurriculum()
  const periods = data?.periods ?? []
  const defaultPeriodStart = findCurrentPeriodStart(periods, todayIso()) ?? periods[0]?.start_date

  return { defaultPeriodStart: defaultPeriodStart ?? '', error, isLoading, periods }
}
