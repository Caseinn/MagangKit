import { FingerprintIcon } from '@phosphor-icons/react'

import type { TodayStatus } from '@/types/dashboard'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { attendanceTone } from '@/lib/attendance'
import { formatDateLong, formatIsoTime } from '@/lib/format'

interface TodayCardProps {
  isLoading: boolean
  isRunning: boolean
  onAbsen: () => void
  today: null | TodayStatus
}

export function TodayCard({ isLoading, isRunning, onAbsen, today }: TodayCardProps) {
  if (isLoading || !today) {
    return (
      <Card className="flex-col items-stretch gap-4 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="h-7 w-56 max-w-full" />
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <Skeleton className="h-8 w-36 rounded-md" />
        </div>
      </Card>
    )
  }

  const tone = attendanceTone(today.state)

  return (
    <Card className="flex-col items-stretch gap-4 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Hari Ini</span>
          <Badge className={tone.className}>{tone.label}</Badge>
          {today.created_at && (
            <span className="text-xs text-muted-foreground">
              Dicatat {formatIsoTime(today.created_at)}
            </span>
          )}
        </div>
        <span className="text-lg font-semibold sm:text-xl">{formatDateLong(today.date)}</span>
      </div>

      <div className="flex flex-col items-start gap-1 sm:items-end">
        <Button disabled={!today.can_absen || isRunning} onClick={onAbsen} size="sm">
          <FingerprintIcon weight="bold" />
          {isRunning ? 'Mengirim\u2026' : 'Absen Sekarang'}
        </Button>
        {!today.can_absen && today.skip_reason && (
          <span className="text-xs text-muted-foreground">{today.skip_reason}</span>
        )}
      </div>
    </Card>
  )
}
