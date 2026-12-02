import type { z } from 'zod'

import type {
  BankAccount as BankAccountSchema,
  ClaimReadiness as ClaimReadinessSchema,
  StipendBlocker as StipendBlockerSchema,
  StipendClaim as StipendClaimSchema,
  StipendResponse as StipendResponseSchema,
  SubmissionWindow as SubmissionWindowSchema,
} from '@/schemas/stipend'

export type BankAccount = z.infer<typeof BankAccountSchema>

export type ClaimReadiness = z.infer<typeof ClaimReadinessSchema>

export type StipendBlocker = z.infer<typeof StipendBlockerSchema>

export type StipendClaim = z.infer<typeof StipendClaimSchema>

export type StipendResponse = z.infer<typeof StipendResponseSchema>

export type SubmissionWindow = z.infer<typeof SubmissionWindowSchema>
