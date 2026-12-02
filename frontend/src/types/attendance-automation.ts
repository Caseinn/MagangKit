import type { z } from 'zod'

import type {
  AbsenAutomationResponse as AbsenAutomationResponseSchema,
  AbsenIssueKey as AbsenIssueKeySchema,
  AbsenIssue as AbsenIssueSchema,
  AbsenRunResult as AbsenRunResultSchema,
  AbsenRunStatus as AbsenRunStatusSchema,
  DailyLogDefaults as DailyLogDefaultsSchema,
} from '@/schemas/attendance-automation'

export type AbsenAutomationResponse = z.infer<typeof AbsenAutomationResponseSchema>

export type AbsenIssue = z.infer<typeof AbsenIssueSchema>

export type AbsenIssueKey = z.infer<typeof AbsenIssueKeySchema>

export type AbsenRunResult = z.infer<typeof AbsenRunResultSchema>

export type AbsenRunStatus = z.infer<typeof AbsenRunStatusSchema>

export type DailyLogDefaults = z.infer<typeof DailyLogDefaultsSchema>

export type ManualAbsenTexts = DailyLogDefaults
