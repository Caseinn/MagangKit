export interface BankAccount {
  account_holder_name: string
  account_number: string
  bank_code: string
  bank_name: string
}

export interface ClaimReadiness {
  blockers: StipendBlocker[]
  period_end: string
  period_start: string
  ready: boolean
  window: SubmissionWindow
}

export interface StipendBlocker {
  code: string
  dates: string[]
  message: string
}

export interface StipendClaim {
  absent_days: number
  bank_account: BankAccount
  ineligible_days: number
  missing_days: number
  paid_leave_days: number
  payable_days: number
  period_end: string
  period_start: string
  present_days: number
  rejected_days: number
  result: string
  submitted_at: null | string
  total_working_days: number
  unpaid_leave_days: number
}

export interface StipendResponse {
  claims: StipendClaim[]
  readiness: ClaimReadiness | null
}

export interface SubmissionWindow {
  closes_at: string
  is_open: boolean
  opens_at: string
}
