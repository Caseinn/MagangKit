import { CheckCircleIcon, PlusIcon } from '@phosphor-icons/react'

import type { ReminderResponse } from '@/types/reminder'

import { SchedulerRunLine } from '@/components/shared/scheduler-run-line'
import { SchedulerSwitch } from '@/components/shared/scheduler-switch'
import { TimeField } from '@/components/shared/time-field'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useReminderScheduleForm } from '@/hooks/use-reminder-schedule-form'
import { formatDateTime } from '@/lib/format'
import { isValidTime } from '@/lib/time'
import { cn } from '@/lib/utils'

interface ReminderScheduleProps {
  isSaving: boolean
  isToggling: boolean
  onSave: (times: string[]) => Promise<unknown>
  onToggleScheduler: (enabled: boolean) => void
  reminder: ReminderResponse
}

export function ReminderSchedule({
  isSaving,
  isToggling,
  onSave,
  onToggleScheduler,
  reminder,
}: ReminderScheduleProps) {
  const { add, allValid, dirty, remove, rows, save, update } = useReminderScheduleForm(
    reminder.times,
    onSave,
  )
  const nextRunAt = reminder.scheduler_next_run_at ?? reminder.next_run_at

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <CardTitle className="text-sm font-semibold">Jadwal Pengingat</CardTitle>
          <SchedulerSwitch
            ariaLabel="Aktifkan jadwal pengingat"
            disabled={isToggling || reminder.times.length === 0}
            onToggle={onToggleScheduler}
            state={reminder.scheduler_state}
          />
        </div>
        <Button disabled={!dirty || isSaving || !allValid} onClick={save} size="xs">
          <CheckCircleIcon weight="bold" />
          {isSaving ? 'Menyimpan\u2026' : 'Simpan'}
        </Button>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 border-t px-4 py-3">
        <div className="flex flex-wrap gap-1.5">
          {rows.length === 0 && (
            <p className="text-sm text-muted-foreground">Belum ada jam pengingat</p>
          )}
          {rows.map((row, index) => {
            const invalid = row.value.trim() !== '' && !isValidTime(row.value)
            return (
              <TimeField
                ariaLabel={`Jam pengingat ${index + 1}`}
                invalid={invalid}
                key={row.id}
                onChange={(value) => update(row.id, value)}
                onRemove={() => remove(row.id)}
                value={row.value}
              />
            )
          })}
          <Button className="h-7" onClick={add} size="xs" variant="outline">
            <PlusIcon weight="bold" />
            Tambah
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>
            Berikutnya{' '}
            <span className="font-medium text-foreground tabular-nums">
              {nextRunAt ? formatDateTime(nextRunAt) : '\u2014'}
            </span>
          </span>
          <span>
            Terakhir{' '}
            <span className="font-medium text-foreground tabular-nums">
              {reminder.last_run_at ? formatDateTime(reminder.last_run_at) : '\u2014'}
            </span>
          </span>
          {reminder.last_run_at && (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 font-medium',
                reminder.last_run_sent
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-muted text-muted-foreground',
              )}
            >
              {reminder.last_run_sent ? 'Terkirim' : 'Dilewati'}
            </span>
          )}
          <SchedulerRunLine
            lastRunAt={reminder.scheduler_last_run_at}
            result={reminder.scheduler_last_result}
          />
        </div>
      </CardContent>
    </Card>
  )
}
