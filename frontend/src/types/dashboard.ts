import type { z } from 'zod'

import type {
  AttendanceState as AttendanceStateSchema,
  AttendanceSummary as AttendanceSummarySchema,
  AutomationHealth as AutomationHealthSchema,
  DailyActivity as DailyActivitySchema,
  DashboardResponse as DashboardResponseSchema,
  PendingApproval as PendingApprovalSchema,
  ReadinessIssueKey as ReadinessIssueKeySchema,
  ReadinessIssue as ReadinessIssueSchema,
  ReadinessReport as ReadinessReportSchema,
  SchedulerState as SchedulerStateSchema,
  TodayStatus as TodayStatusSchema,
} from '@/schemas/dashboard'

export type AttendanceState = z.infer<typeof AttendanceStateSchema>

export type AttendanceSummary = z.infer<typeof AttendanceSummarySchema>

export type AutomationHealth = z.infer<typeof AutomationHealthSchema>

export type DailyActivity = z.infer<typeof DailyActivitySchema>

export type DashboardResponse = z.infer<typeof DashboardResponseSchema>

export type PendingApproval = z.infer<typeof PendingApprovalSchema>

export type ReadinessIssue = z.infer<typeof ReadinessIssueSchema>

export type ReadinessIssueKey = z.infer<typeof ReadinessIssueKeySchema>

export type ReadinessReport = z.infer<typeof ReadinessReportSchema>

export type SchedulerState = z.infer<typeof SchedulerStateSchema>

export type TodayStatus = z.infer<typeof TodayStatusSchema>
