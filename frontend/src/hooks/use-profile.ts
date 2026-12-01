import type { MagangHubProfile } from '@/types/profile'

import { useAsyncData } from '@/hooks/use-async-data'
import { fetchProfile } from '@/lib/api-client'

const PLACEHOLDER_PROFILE: MagangHubProfile = {
  active: false,
  batch_name: '',
  company: '',
  company_address: '',
  email: '',
  end_date: '',
  id: '',
  job_role: '',
  latitude: '',
  location: '',
  longitude: '',
  mentor_email: '',
  mentor_name: '',
  name: 'Belum Tersambung',
  off_days: [],
  photo_url: '',
  province_code: '',
  province_name: '',
  start_date: '',
}

interface ProfileState {
  error: null | string
  isLoading: boolean
  profile: MagangHubProfile
}

/** Returns the MagangHub identity shown across the Panel. */
export function useProfile(): ProfileState {
  const { data, error, isLoading } = useAsyncData(fetchProfile, 'Gagal Memuat Profil')

  return { error, isLoading, profile: data ?? PLACEHOLDER_PROFILE }
}
