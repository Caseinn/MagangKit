import { PencilSimpleLineIcon } from '@phosphor-icons/react'

import type { DailyLogField } from '@/components/shared/daily-log-fields'

import { DailyLogFields } from '@/components/shared/daily-log-fields'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useManualAbsenForm } from '@/hooks/use-manual-absen-form'
import { formatDateLong } from '@/lib/format'

interface HistoryManualFormProps {
  date: string
  onSubmitted: () => void
}

const fields: DailyLogField[] = [
  {
    key: 'activity_log',
    label: 'Uraian Aktivitas',
    placeholder: 'Kegiatan apa yang Anda kerjakan hari ini?',
  },
  {
    key: 'lesson_learned',
    label: 'Pembelajaran Yang Diperoleh',
    placeholder: 'Apa yang Anda pelajari hari ini?',
  },
  {
    key: 'obstacles',
    label: 'Kendala yang Dialami',
    placeholder: 'Kendala yang Anda hadapi, atau tegaskan bila tidak ada kendala berarti.',
  },
]

export function HistoryManualForm({ date, onSubmitted }: HistoryManualFormProps) {
  const { canSubmit, isSubmitting, submit, texts, update } = useManualAbsenForm(onSubmitted)

  return (
    <Card aria-label="Form Absen Manual" className="gap-0 py-0" role="region">
      <CardHeader className="flex flex-row items-center gap-2 border-b px-4 py-3">
        <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <PencilSimpleLineIcon className="size-4" weight="bold" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <CardTitle className="text-sm font-semibold">Isi Absen Manual</CardTitle>
          <span className="text-xs text-muted-foreground">{formatDateLong(date)}</span>
        </div>
      </CardHeader>

      <CardContent className="px-4 py-4">
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <DailyLogFields fields={fields} onChange={update} required texts={texts} />

          <div className="flex items-center justify-end gap-2">
            <Button disabled={!canSubmit || isSubmitting} type="submit">
              {isSubmitting ? 'Mengirim Absen' : 'Kirim Absen'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
