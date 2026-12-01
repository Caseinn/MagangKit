import { ArrowRightIcon, HourglassIcon } from '@phosphor-icons/react'

import type { PendingApproval } from '@/types/dashboard'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatDateLong } from '@/lib/format'

interface PendingApprovalStripProps {
  onOpenHistory: () => void
  pending: PendingApproval
}

export function PendingApprovalStrip({ onOpenHistory, pending }: PendingApprovalStripProps) {
  if (pending.count === 0) {
    return null
  }

  return (
    <Card className="flex-row items-center gap-3 px-4 py-2.5">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-sky-50 text-sky-600">
        <HourglassIcon className="size-4" weight="bold" />
      </div>
      <p className="min-w-0 flex-1 text-sm">
        <span className="font-medium">{pending.count} Hari Menunggu Persetujuan Mentor</span>
        {pending.earliest_date && (
          <>
            <span className="mx-1.5 text-muted-foreground">·</span>
            <span className="text-muted-foreground">
              Sejak {formatDateLong(pending.earliest_date)}
            </span>
          </>
        )}
      </p>
      <Button
        className="shrink-0 text-muted-foreground"
        onClick={onOpenHistory}
        size="xs"
        variant="ghost"
      >
        Lihat
        <ArrowRightIcon weight="bold" />
      </Button>
    </Card>
  )
}
