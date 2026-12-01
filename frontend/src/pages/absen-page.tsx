import { useNavigate } from 'react-router'

import { AbsenDailyLog } from '@/components/absen/absen-daily-log'
import { AbsenSchedule } from '@/components/absen/absen-schedule'
import { AbsenSkeleton } from '@/components/absen/absen-skeleton'
import { AbsenStatusCard } from '@/components/absen/absen-status-card'
import { NotificationChannelStrip } from '@/components/absen/notification-channel-strip'
import { ErrorState } from '@/components/shared/error-state'
import { useAbsenAutomation } from '@/hooks/use-absen-automation'
import { useRunAbsenNow } from '@/hooks/use-run-absen-now'
import { useSchedulerToggle } from '@/hooks/use-scheduler-toggle'
import { useUpdateClockInTime } from '@/hooks/use-update-clock-in-time'
import { useUpdateDailyLog } from '@/hooks/use-update-daily-log'

export function AbsenPage() {
  const { data, error, isLoading, reload, replace } = useAbsenAutomation()
  const { isSaving: isSavingTime, save: saveTime } = useUpdateClockInTime(replace)
  const { isSaving: isSavingLog, save: saveLog } = useUpdateDailyLog(replace)
  const { isToggling, toggle } = useSchedulerToggle(reload)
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
        onRunNow={run}
        onSave={saveTime}
      />
      <AbsenDailyLog automation={data} isSaving={isSavingLog} onSave={saveLog} />
      <NotificationChannelStrip telegramConfigured={data.telegram_configured} />
    </div>
  )
}
