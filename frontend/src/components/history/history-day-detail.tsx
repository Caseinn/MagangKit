import type { ReactNode } from 'react'

import { HourglassIcon, SealCheckIcon, WarningCircleIcon } from '@phosphor-icons/react'

import type { CalendarDay } from '@/types/history'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { attendanceTone } from '@/lib/attendance'
import { formatDateLong, formatIsoTime } from '@/lib/format'
import { cn } from '@/lib/utils'

interface ApprovalBadgeProps {
  approval: string
}

interface DetailBlockProps {
  children: ReactNode
  label: string
}

interface HistoryDayDetailProps {
  day: CalendarDay
}

export function HistoryDayDetail({ day }: HistoryDayDetailProps) {
  const tone = attendanceTone(day.state)

  return (
    <Card aria-label="Detail Absen" className="gap-0 py-0" role="region">
      <CardHeader className="flex flex-row items-center gap-2 border-b px-4 py-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <CardTitle className="text-sm font-semibold">{formatDateLong(day.date)}</CardTitle>
          <span className="text-xs text-muted-foreground">Detail Absen</span>
        </div>
        <Badge className={tone.className}>{tone.label}</Badge>
      </CardHeader>

      <CardContent className="flex flex-col gap-4 px-4 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <ApprovalBadge approval={day.approval} />
          {day.created_at && (
            <span className="text-xs text-muted-foreground tabular-nums">
              Dicatat {formatIsoTime(day.created_at)}
            </span>
          )}
        </div>

        {day.state === 'leave' && day.leave_reason && (
          <DetailBlock label="Alasan Izin">
            <p className="text-sm">{day.leave_reason}</p>
          </DetailBlock>
        )}

        {day.state === 'holiday' && day.holiday && (
          <DetailBlock
            label={day.holiday_scope === 'NATIONAL' ? 'Libur Nasional' : 'Libur Provinsi'}
          >
            <p className="text-sm">{day.holiday}</p>
          </DetailBlock>
        )}

        {day.state === 'off_day' && (
          <DetailBlock label="Libur Akhir Pekan">
            <p className="text-sm text-muted-foreground">
              Hari ini termasuk hari libur mingguan sesuai jadwal magang.
            </p>
          </DetailBlock>
        )}

        {day.state === 'present' && (
          <>
            <DetailBlock label="Uraian Aktivitas">
              <p className="text-sm">{day.activity_log || 'Tidak Tercatat'}</p>
            </DetailBlock>
            <DetailBlock label="Pembelajaran Yang Diperoleh">
              <p className="text-sm">{day.lesson_learned || 'Tidak Tercatat'}</p>
            </DetailBlock>
            <DetailBlock label="Kendala">
              <p className={cn('text-sm', !day.obstacles && 'text-muted-foreground')}>
                {day.obstacles || 'Tidak Ada Kendala'}
              </p>
            </DetailBlock>
          </>
        )}

        {day.state === 'absent' && (
          <div className="flex items-start gap-2 rounded-md bg-amber-50 px-3 py-2 text-amber-700">
            <WarningCircleIcon className="mt-px size-4 shrink-0" weight="fill" />
            <p className="text-xs">
              Tidak ada absen yang tercatat pada hari kerja ini. Portal mengunci tanggal lampau,
              jadi hari ini tidak bisa diisi lagi.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function ApprovalBadge({ approval }: ApprovalBadgeProps) {
  if (approval === 'APPROVED') {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
        <SealCheckIcon className="size-3.5" weight="fill" />
        Disetujui Mentor
      </span>
    )
  }
  if (approval === 'SUBMITTED') {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-amber-600">
        <HourglassIcon className="size-3.5" weight="fill" />
        Menunggu Persetujuan
      </span>
    )
  }
  return null
}

function DetailBlock({ children, label }: DetailBlockProps) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}
