import type { AutomationHealth, DashboardResponse } from '@/types/dashboard'

import { useAsyncData } from '@/hooks/use-async-data'
import { fetchDashboard } from '@/lib/api-client'

interface DashboardState {
  automation: AutomationHealth | null
  data: DashboardResponse | null
  error: null | string
  isLoading: boolean
  summaryTitle: string
}

/** Loads every block the Ringkasan screen needs in one request. */
export function useDashboard(): DashboardState {
  const { data, error, isLoading } = useAsyncData(fetchDashboard, 'Gagal Memuat Ringkasan')

  return {
    automation: data
      ? {
          clock_in_time: data.clock_in_time,
          readiness: data.readiness,
          scheduler_state: data.scheduler_state,
        }
      : null,
    data,
    error,
    isLoading,
    summaryTitle: data ? `Ringkasan Bulan ${data.summary.month_number}` : 'Ringkasan Bulan Ini',
  }
}
