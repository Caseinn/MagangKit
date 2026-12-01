import { CheckCircleIcon } from '@phosphor-icons/react'

import type { DailyLogField } from '@/components/shared/daily-log-fields'
import type { AbsenAutomationResponse, DailyLogDefaults } from '@/types/attendance-automation'

import { DailyLogFields } from '@/components/shared/daily-log-fields'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAbsenDailyLogForm } from '@/hooks/use-absen-daily-log-form'
import { todayIso } from '@/lib/format'

interface AbsenDailyLogProps {
  automation: AbsenAutomationResponse
  isSaving: boolean
  onSave: (defaults: DailyLogDefaults) => Promise<unknown>
}

const fields: DailyLogField[] = [
  {
    key: 'activity_log',
    label: 'Uraian Aktivitas',
    placeholder:
      'Menjalankan kegiatan magang hari ini dengan mengikuti arahan mentor dan menyelesaikan aktivitas yang berkaitan dengan tugas serta kebutuhan proyek yang sedang dikerjakan.',
  },
  {
    key: 'lesson_learned',
    label: 'Pembelajaran Yang Diperoleh',
    placeholder:
      'Memperoleh pengalaman dan pemahaman baru dari kegiatan magang hari ini, terutama terkait proses kerja, koordinasi, serta penerapan pengetahuan dalam penyelesaian tugas proyek.',
  },
  {
    key: 'obstacles',
    label: 'Kendala yang Dialami',
    placeholder:
      'Tidak terdapat kendala berarti selama kegiatan magang hari ini. Aktivitas dapat dilaksanakan dengan baik sesuai arahan mentor dan kebutuhan pekerjaan yang sedang dilakukan.',
  },
]

export function AbsenDailyLog({ automation, isSaving, onSave }: AbsenDailyLogProps) {
  const { canSave, dirty, save, texts, update } = useAbsenDailyLogForm({
    defaults: automation.daily_log,
    onSave,
  })

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex min-w-0 flex-col">
          <CardTitle className="text-sm font-semibold">Teks Absen Harian</CardTitle>
          <span className="text-xs text-muted-foreground">
            Dipakai saat absen otomatis {todayIso()}
          </span>
        </div>
        <Button disabled={!dirty || isSaving || !canSave} onClick={save} size="xs">
          <CheckCircleIcon weight="bold" />
          {isSaving ? 'Menyimpan\u2026' : 'Simpan'}
        </Button>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 border-t px-4 py-3">
        <DailyLogFields fields={fields} idPrefix="absen" onChange={update} texts={texts} />
      </CardContent>
    </Card>
  )
}
