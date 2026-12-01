import { XIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface TimeFieldProps {
  ariaLabel: string
  invalid: boolean
  onChange: (value: string) => void
  onRemove?: () => void
  value: string
}

/** Renders one ``HH:MM`` input with its WIB suffix and an optional remove control. */
export function TimeField({ ariaLabel, invalid, onChange, onRemove, value }: TimeFieldProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-1 rounded-md border bg-card py-0.5 pr-0.5 pl-2',
        invalid && 'border-destructive',
      )}
    >
      <Input
        aria-invalid={invalid}
        aria-label={ariaLabel}
        className="h-6 w-14 border-0 bg-transparent p-0 text-center text-sm font-medium tabular-nums shadow-none focus-visible:ring-0"
        inputMode="numeric"
        maxLength={5}
        onChange={(event) => onChange(event.target.value)}
        placeholder="16:00"
        value={value}
      />
      <span className={cn('text-[0.7rem] text-muted-foreground', !onRemove && 'pr-1.5')}>WIB</span>
      {onRemove && (
        <Button
          aria-label="Hapus jam pengingat"
          className="size-5 text-muted-foreground"
          onClick={onRemove}
          size="icon-xs"
          variant="ghost"
        >
          <XIcon className="size-3" weight="bold" />
        </Button>
      )}
    </div>
  )
}
