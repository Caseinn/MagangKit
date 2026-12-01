import { CalendarCheckIcon } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'

interface BrandMarkProps {
  className?: string
  compact?: boolean
  inverted?: boolean
}

/** Product lockup: the calendar tile plus the Auto Absen wordmark. */
export function BrandMark({ className, compact = false, inverted = false }: BrandMarkProps) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        className={cn(
          'flex aspect-square items-center justify-center rounded-lg',
          compact ? 'size-8' : 'size-10',
          inverted
            ? 'bg-primary-foreground/15 text-primary-foreground'
            : 'bg-primary text-primary-foreground',
        )}
      >
        <CalendarCheckIcon className={compact ? 'size-4' : 'size-5'} weight="bold" />
      </div>
      <div className="grid leading-tight">
        <span className={cn('text-sm font-semibold', inverted && 'text-primary-foreground')}>
          Auto Absen
        </span>
        <span
          className={cn(
            'text-xs',
            inverted ? 'text-primary-foreground/70' : 'text-muted-foreground',
          )}
        >
          MagangHub
        </span>
      </div>
    </div>
  )
}
