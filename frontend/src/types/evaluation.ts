import type { z } from 'zod'

import type {
  CurriculumGrade as CurriculumGradeSchema,
  MonthlyReport as MonthlyReportSchema,
} from '@/schemas/evaluation'

export type CurriculumGrade = z.infer<typeof CurriculumGradeSchema>

export type MonthlyReport = z.infer<typeof MonthlyReportSchema>
