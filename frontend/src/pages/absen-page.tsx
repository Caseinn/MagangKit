import { useNavigate } from 'react-router'

import { AbsenDailyLog } from '@/components/absen/absen-daily-log'
import { AbsenSchedule } from '@/components/absen/absen-schedule'
import { AbsenSkeleton } from '@/components/absen/absen-skeleton'
import { AbsenStatusCard } from '@/components/absen/absen-status-card'
import { ChannelSummary, ChannelSummarySkeleton } from '@/components/shared/channel-summary'
import { ErrorState } from '@/components/shared/error-state'
import { useAbsenAutomation } from '@/hooks/use-absen-automation'
import { useReminder } from '@/hooks/use-reminder'
import { useRunAbsenNow } from '@/hooks/use-run-absen-now'
import { useSchedulerToggle } from '@/hooks/use-scheduler-toggle'
import { useUpdateClockInTime } from '@/hooks/use-update-clock-in-time'
import { useUpdateDailyLog } from '@/hooks/use-update-daily-log'
import { setSchedulerEnabled } from '@/lib/api-client'

export function AbsenPage() {
  const { data, error, isLoading, patch, reload, replace } = useAbsenAutomation()
  const reminder = useReminder()
  const { isSaving: isSavingTime, save: saveTime } = useUpdateClockInTime(replace)
  const { isSaving: isSavingLog, save: saveLog } = useUpdateDailyLog(replace)
  const { isToggling, toggle } = useSchedulerToggle(setSchedulerEnabled, (state) => {
    patch((current) => ({ ...current, scheduler_state: state }))
    reload()
  })
  const { isRunning, run } = useRunAbsenNow()
  const navigate = useNavigate()

  if (isLoading) {
    return <AbsenSkeleton />
  }

  if (error || !data) {
    return <ErrorState message={error ?? 'Gagal Memuat Absen Otomatis'} />
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      <AbsenStatusCard
        automation={data}
        isToggling={isToggling}
        onOpenSettings={() => navigate('/pengaturan')}
        onToggleScheduler={toggle}
      />
      <AbsenSchedule
        automation={data}
        isRunning={isRunning}
        isSaving={isSavingTime}
        isToggling={isToggling}
        onRunNow={run}
        onSave={saveTime}
        onToggleScheduler={toggle}
      />
      <AbsenDailyLog automation={data} isSaving={isSavingLog} onSave={saveLog} />
      {reminder.data ? (
        <ChannelSummary channels={reminder.data.channels} />
      ) : reminder.isLoading ? (
        <ChannelSummarySkeleton />
      ) : null}
    </div>
  )
}
