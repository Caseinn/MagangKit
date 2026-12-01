import type { BankAccount, ClaimReadiness, StipendClaim } from '@/types/stipend'

import { humanizeEnum } from '@/lib/format'

export interface ClaimDayCount {
  className?: string
  label: string
  value: number
}

export interface ClaimTone {
  className: string
  label: string
}

const claimTones: Record<string, ClaimTone> = {
  PAID: { className: 'bg-emerald-50 text-emerald-600', label: 'Sudah Dibayar' },
  PAYMENT_DUE: { className: 'bg-sky-50 text-sky-600', label: 'Siap Dibayar' },
  REJECTED: { className: 'bg-red-50 text-red-600', label: 'Ditolak' },
}

/** Returns the day counts worth showing for a claim, always including its working days. */
export function claimDayCounts(claim: StipendClaim): ClaimDayCount[] {
  return [
    { label: 'Hari Kerja', value: claim.total_working_days },
    { className: 'text-emerald-600', label: 'Hadir', value: claim.present_days },
    { className: 'text-sky-600', label: 'Izin Berbayar', value: claim.paid_leave_days },
    { className: 'text-amber-600', label: 'Izin Tidak Berbayar', value: claim.unpaid_leave_days },
    { className: 'text-red-600', label: 'Tidak Hadir', value: claim.absent_days },
    { className: 'text-amber-600', label: 'Tanpa Keterangan', value: claim.missing_days },
    { className: 'text-red-600', label: 'Ditolak', value: claim.rejected_days },
    { label: 'Tidak Layak', value: claim.ineligible_days },
  ].filter((item) => item.value > 0 || item.label === 'Hari Kerja')
}

/** Returns the Indonesian label for the next claim's readiness. */
export function claimReadinessLabel(readiness: ClaimReadiness): string {
  if (readiness.ready) {
    return 'Siap Diajukan'
  }
  if (readiness.window.is_open) {
    return 'Belum Bisa Diajukan'
  }
  return 'Belum Dibuka'
}

/** Returns the Indonesian label and tint for an allowance claim result. */
export function claimTone(result: string): ClaimTone {
  if (!result) {
    return { className: 'bg-muted text-muted-foreground', label: 'Belum Ada Status' }
  }
  return (
    claimTones[result] ?? {
      className: 'bg-muted text-muted-foreground',
      label: humanizeEnum(result),
    }
  )
}

/** Returns the bank account from the most recent claim, or null when none carries one. */
export function latestBankAccount(claims: StipendClaim[]): BankAccount | null {
  const latest = claims.find((claim) => claim.bank_account?.account_number)
  return latest?.bank_account ?? null
}
