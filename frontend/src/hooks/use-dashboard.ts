import type { AutomationHealth, DashboardResponse, SchedulerState } from '@/types/dashboard'

import { useAsyncData } from '@/hooks/use-async-data'
import { fetchDashboard, fetchSchedulerState } from '@/lib/api-client'

interface DashboardPayload {
  dashboard: DashboardResponse
  schedulerState: SchedulerState
}

interface DashboardState {
  automation: AutomationHealth | null
  data: DashboardResponse | null
  error: null | string
  isLoading: boolean
  schedulerState: SchedulerState
  summaryTitle: string
}

/** Loads every block the Ringkasan screen needs in one pass. */
export function useDashboard(): DashboardState {
  const { data, error, isLoading } = useAsyncData(loadDashboard, 'Gagal Memuat Ringkasan')

  return {
    automation: data
      ? {
          clock_in_time: data.dashboard.clock_in_time,
          readiness: data.dashboard.readiness,
          scheduler_state: data.schedulerState,
        }
      : null,
    data: data?.dashboard ?? null,
    error,
    isLoading,
    schedulerState: data?.schedulerState ?? 'missing',
    summaryTitle: data
      ? `Ringkasan Bulan ${data.dashboard.summary.month_number}`
      : 'Ringkasan Bulan Ini',
  }
}

function loadDashboard(): Promise<DashboardPayload> {
  return Promise.all([fetchDashboard(), fetchSchedulerState()]).then(
    ([dashboard, schedulerState]) => ({ dashboard, schedulerState }),
  )
}
