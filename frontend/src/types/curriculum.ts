import type { z } from 'zod'

import type {
  CurriculumMaterial as CurriculumMaterialSchema,
  CurriculumPeriod as CurriculumPeriodSchema,
  CurriculumResponse as CurriculumResponseSchema,
} from '@/schemas/curriculum'

export type CurriculumMaterial = z.infer<typeof CurriculumMaterialSchema>

export type CurriculumPeriod = z.infer<typeof CurriculumPeriodSchema>

export type CurriculumResponse = z.infer<typeof CurriculumResponseSchema>
