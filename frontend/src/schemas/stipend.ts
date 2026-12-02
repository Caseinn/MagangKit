import { z } from 'zod'

import { IsoDate } from '@/schemas/primitives'

export const BankAccount = z.object({
  account_holder_name: z.string(),
  account_number: z.string(),
  bank_code: z.string(),
  bank_name: z.string(),
})

export const StipendBlocker = z.object({
  code: z.string(),
  dates: z.array(IsoDate),
  message: z.string(),
})

export const SubmissionWindow = z.object({
  closes_at: z.string(),
  is_open: z.boolean(),
  opens_at: z.string(),
})

export const ClaimReadiness = z.object({
  blockers: z.array(StipendBlocker),
  period_end: IsoDate,
  period_start: IsoDate,
  ready: z.boolean(),
  window: SubmissionWindow,
})

export const StipendClaim = z.object({
  absent_days: z.number(),
  bank_account: BankAccount,
  ineligible_days: z.number(),
  missing_days: z.number(),
  paid_leave_days: z.number(),
  payable_days: z.number(),
  period_end: IsoDate,
  period_start: IsoDate,
  present_days: z.number(),
  rejected_days: z.number(),
  result: z.string(),
  submitted_at: z.string().nullable(),
  total_working_days: z.number(),
  unpaid_leave_days: z.number(),
})

export const StipendResponse = z.object({
  claims: z.array(StipendClaim),
  readiness: ClaimReadiness.nullable(),
})
