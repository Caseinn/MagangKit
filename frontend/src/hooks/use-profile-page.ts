import type { MapPoint } from '@/lib/map'
import type { MagangHubProfile } from '@/types/profile'
import type { BankAccount } from '@/types/stipend'

import { useProfile } from '@/hooks/use-profile'
import { useStipend } from '@/hooks/use-stipend'
import { toMapPoint } from '@/lib/map'
import { latestBankAccount } from '@/lib/stipend'

interface ProfilePageState {
  bank: BankAccount | null
  error: null | string
  isLoading: boolean
  point: MapPoint | null
  profile: MagangHubProfile
}

/** Loads the profile and the bank account shown alongside it. */
export function useProfilePage(): ProfilePageState {
  const { error, isLoading, profile } = useProfile()
  const { data: stipend } = useStipend()

  return {
    bank: latestBankAccount(stipend?.claims ?? []),
    error,
    isLoading,
    point: toMapPoint(profile.latitude, profile.longitude),
    profile,
  }
}
