import { z } from 'zod'

import { IsoDate } from '@/schemas/primitives'

export const Grade = z.enum(['EXCELLENT', 'GOOD', 'SATISFACTORY', 'POOR'])

export const CurriculumGrade = z.object({
  grade: z.string(),
  subject: z.string(),
})

export const MonthlyReport = z.object({
  curriculum_grades: z.array(CurriculumGrade),
  end_date: IsoDate,
  grades: z.record(z.string(), z.string()),
  mentor_feedback: z.string(),
  start_date: IsoDate,
  state: z.string(),
})
