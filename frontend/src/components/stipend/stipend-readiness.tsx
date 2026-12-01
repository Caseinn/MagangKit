import { CalendarCheckIcon, HourglassMediumIcon, WarningCircleIcon } from '@phosphor-icons/react'

import type { ClaimReadiness } from '@/types/stipend'

import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { formatDateRange, formatDateTime } from '@/lib/format'
import { claimReadinessLabel } from '@/lib/stipend'
import { cn } from '@/lib/utils'

interface StipendReadinessProps {
  readiness: ClaimReadiness
}

export function StipendReadiness({ readiness }: StipendReadinessProps) {
  const ready = readiness.ready
  const windowText =
    readiness.window.opens_at && readiness.window.closes_at
      ? `Pengajuan Dibuka ${formatDateTime(readiness.window.opens_at)} Sampai ${formatDateTime(
          readiness.window.closes_at,
        )}`
      : null

  return (
    <Card
      className={cn(
        'gap-3 p-4',
        ready ? 'border-emerald-200 bg-emerald-50/60' : 'border-amber-200 bg-amber-50/60',
      )}
      role="status"
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            ready ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600',
          )}
        >
          {ready ? (
            <CalendarCheckIcon className="size-5" weight="bold" />
          ) : (
            <HourglassMediumIcon className="size-5" weight="bold" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">Pengajuan Uang Saku</span>
            <Badge
              className={cn(
                'border-transparent',
                ready ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600',
              )}
            >
              {claimReadinessLabel(readiness)}
            </Badge>
          </div>
          <span className="text-xs text-muted-foreground">
            {formatDateRange(readiness.period_start, readiness.period_end)}
          </span>
          {windowText && (
            <span className="text-xs text-muted-foreground tabular-nums">{windowText}</span>
          )}
        </div>
      </div>

      {readiness.blockers.length > 0 && (
        <ul className="flex flex-col gap-1.5 pl-12">
          {readiness.blockers.map((blocker) => (
            <li className="flex items-start gap-2 text-xs" key={blocker.code}>
              <WarningCircleIcon
                className={cn(
                  'mt-px size-3.5 shrink-0',
                  ready ? 'text-emerald-600' : 'text-amber-600',
                )}
                weight="fill"
              />
              <span>
                {blocker.message}
                {blocker.dates.length > 0 && (
                  <span className="text-muted-foreground"> ({blocker.dates.length} Hari)</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
