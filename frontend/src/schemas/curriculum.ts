import { z } from 'zod'

import { IsoDate } from '@/schemas/primitives'

export const CurriculumMaterialType = z.enum(['assignment', 'practice', 'theory'])

export const CurriculumMaterial = z.object({
  description: z.string(),
  duration_days_max: z.number().nullable(),
  duration_days_min: z.number().nullable(),
  id: z.string(),
  month: z.number().nullable(),
  sequence: z.number().nullable(),
  subject: z.string(),
  type: z.string(),
})

export const CurriculumPeriod = z.object({
  end_date: IsoDate,
  learning_focus: z.string().nullable(),
  materials: z.array(CurriculumMaterial),
  month_number: z.number().nullable(),
  report_state: z.string().nullable(),
  source: z.string(),
  start_date: IsoDate,
})

export const CurriculumResponse = z.object({
  account: z.string(),
  periods: z.array(CurriculumPeriod),
})
