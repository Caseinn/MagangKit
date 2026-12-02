import { useNavigate } from 'react-router'

import { ReminderSchedule } from '@/components/reminder/reminder-schedule'
import { ReminderSkeleton } from '@/components/reminder/reminder-skeleton'
import { ReminderStatusCard } from '@/components/reminder/reminder-status-card'
import { ChannelSummary } from '@/components/shared/channel-summary'
import { ErrorState } from '@/components/shared/error-state'
import { useReminder } from '@/hooks/use-reminder'
import { useSchedulerToggle } from '@/hooks/use-scheduler-toggle'
import { useUpdateReminderTimes } from '@/hooks/use-update-reminder-times'
import { setReminderSchedulerEnabled } from '@/lib/api-client'

export function ReminderPage() {
  const { data, error, isLoading, patch, reload, replace } = useReminder()
  const { isSaving, save } = useUpdateReminderTimes(replace)
  const { isToggling, toggle } = useSchedulerToggle(setReminderSchedulerEnabled, (state) => {
    patch((current) => ({ ...current, scheduler_state: state }))
    reload()
  })
  const navigate = useNavigate()

  if (isLoading) {
    return <ReminderSkeleton />
  }

  if (error || !data) {
    return <ErrorState message={error ?? 'Gagal Memuat Pengingat'} />
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      <ReminderStatusCard
        isToggling={isToggling}
        onOpenSettings={() => navigate('/pengaturan')}
        onToggleScheduler={toggle}
        reminder={data}
      />
      <ReminderSchedule
        isSaving={isSaving}
        isToggling={isToggling}
        onSave={save}
        onToggleScheduler={toggle}
        reminder={data}
      />
      <ChannelSummary channels={data.channels} />
    </div>
  )
}
