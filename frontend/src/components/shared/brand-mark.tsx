import { CalendarCheckIcon } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'

interface BrandMarkProps {
  className?: string
  compact?: boolean
  inverted?: boolean
}

/** Product lockup: the calendar tile plus the MagangKit wordmark. */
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
      <span
        className={cn('text-sm leading-tight font-semibold', inverted && 'text-primary-foreground')}
      >
        MagangKit
      </span>
    </div>
  )
}
