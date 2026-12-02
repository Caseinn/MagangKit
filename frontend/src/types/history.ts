import type { z } from 'zod'

import type {
  CalendarDay as CalendarDaySchema,
  CalendarPeriod as CalendarPeriodSchema,
  CalendarResponse as CalendarResponseSchema,
} from '@/schemas/history'

export type CalendarDay = z.infer<typeof CalendarDaySchema>

export type CalendarPeriod = z.infer<typeof CalendarPeriodSchema>

export type CalendarResponse = z.infer<typeof CalendarResponseSchema>
