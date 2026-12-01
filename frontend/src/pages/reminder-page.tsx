import { useNavigate } from 'react-router'

import { ReminderChannelsCard } from '@/components/reminder/reminder-channels-card'
import { ReminderSchedule } from '@/components/reminder/reminder-schedule'
import { ReminderSkeleton } from '@/components/reminder/reminder-skeleton'
import { ReminderStatusCard } from '@/components/reminder/reminder-status-card'
import { ErrorState } from '@/components/shared/error-state'
import { useReminder } from '@/hooks/use-reminder'
import { useSchedulerToggle } from '@/hooks/use-scheduler-toggle'
import { useTestReminder } from '@/hooks/use-test-reminder'
import { useUpdateReminderTimes } from '@/hooks/use-update-reminder-times'

export function ReminderPage() {
  const { data, error, isLoading, reload, replace } = useReminder()
  const { isSaving, save } = useUpdateReminderTimes(replace)
  const { isToggling, toggle } = useSchedulerToggle(reload)
  const { pendingId, send } = useTestReminder()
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
      <ReminderSchedule isSaving={isSaving} onSave={save} reminder={data} />
      <ReminderChannelsCard channels={data.channels} onSendTest={send} pendingId={pendingId} />
    </div>
  )
}
