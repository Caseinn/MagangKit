import { CheckCircleIcon, PlayIcon } from '@phosphor-icons/react'

import type { AbsenAutomationResponse } from '@/types/attendance-automation'

import { TimeField } from '@/components/shared/time-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAbsenScheduleForm } from '@/hooks/use-absen-schedule-form'
import { lastRunTone } from '@/lib/attendance-automation'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

interface AbsenScheduleProps {
  automation: AbsenAutomationResponse
  isRunning: boolean
  isSaving: boolean
  onRunNow: () => void
  onSave: (time: string) => Promise<unknown>
}

export function AbsenSchedule({
  automation,
  isRunning,
  isSaving,
  onRunNow,
  onSave,
}: AbsenScheduleProps) {
  const { dirty, invalid, save, update, valid, value } = useAbsenScheduleForm({
    initial: automation.clock_in_time ?? '',
    onSave,
  })
  const runTone = lastRunTone(automation.last_run_status)

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <CardTitle className="text-sm font-semibold">Jadwal Absen Otomatis</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={isRunning} onClick={onRunNow} size="xs" variant="outline">
            <PlayIcon weight="bold" />
            {isRunning ? 'Menjalankan\u2026' : 'Jalankan Sekarang'}
          </Button>
          <Button disabled={!dirty || isSaving || !valid} onClick={save} size="xs">
            <CheckCircleIcon weight="bold" />
            {isSaving ? 'Menyimpan\u2026' : 'Simpan'}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 border-t px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Jam Absen</span>
            <TimeField
              ariaLabel="Jam absen otomatis"
              invalid={invalid}
              onChange={update}
              value={value}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>
            Berikutnya{' '}
            <span className="font-medium text-foreground tabular-nums">
              {automation.next_run_at ? formatDateTime(automation.next_run_at) : '\u2014'}
            </span>
          </span>
          <span>
            Terakhir{' '}
            <span className="font-medium text-foreground tabular-nums">
              {automation.last_run_at ? formatDateTime(automation.last_run_at) : '\u2014'}
            </span>
          </span>
          {automation.last_run_at && (
            <Badge className={cn('border-transparent', runTone.className)}>{runTone.label}</Badge>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
