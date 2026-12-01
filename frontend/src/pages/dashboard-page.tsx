import { useNavigate } from 'react-router'

import { AttendanceSummaryCards } from '@/components/dashboard/attendance-summary-cards'
import { AutomationCard } from '@/components/dashboard/automation-card'
import { PendingApprovalStrip } from '@/components/dashboard/pending-approval-strip'
import { RecentActivity } from '@/components/dashboard/recent-activity'
import { TodayCard } from '@/components/dashboard/today-card'
import { ErrorState } from '@/components/shared/error-state'
import { useDashboard } from '@/hooks/use-dashboard'
import { useRunAbsen } from '@/hooks/use-run-absen'

export function DashboardPage() {
  const { automation, data, error, isLoading, summaryTitle } = useDashboard()
  const { isRunning, run } = useRunAbsen()
  const navigate = useNavigate()

  if (error) {
    return <ErrorState message={error} />
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <TodayCard
        isLoading={isLoading}
        isRunning={isRunning}
        onAbsen={run}
        today={data?.today ?? null}
      />

      <AutomationCard
        automation={automation}
        isLoading={isLoading}
        onOpenSettings={() => navigate('/pengaturan')}
      />

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold">{summaryTitle}</h2>
        <AttendanceSummaryCards isLoading={isLoading} summary={data?.summary ?? null} />
      </section>

      {data && data.pending.count > 0 && (
        <PendingApprovalStrip onOpenHistory={() => navigate('/riwayat')} pending={data.pending} />
      )}

      <RecentActivity
        activity={data?.recent ?? []}
        isLoading={isLoading}
        onSeeAll={() => navigate('/riwayat')}
      />
    </div>
  )
}
