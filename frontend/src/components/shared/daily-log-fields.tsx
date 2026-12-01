import type { DailyLogDefaults } from '@/types/attendance-automation'

import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DAILY_LOG_MIN_LENGTH, isValidDailyLogField } from '@/lib/attendance-automation'
import { cn } from '@/lib/utils'

export interface DailyLogField {
  key: keyof DailyLogDefaults
  label: string
  placeholder: string
}

interface DailyLogFieldsProps {
  fields: DailyLogField[]
  idPrefix?: string
  onChange: (key: keyof DailyLogDefaults, value: string) => void
  required?: boolean
  texts: DailyLogDefaults
}

/** Renders the three daily log textareas with their counters and validity state. */
export function DailyLogFields({
  fields,
  idPrefix,
  onChange,
  required = false,
  texts,
}: DailyLogFieldsProps) {
  return fields.map((field) => {
    const id = idPrefix ? `${idPrefix}-${field.key}` : field.key
    const value = texts[field.key]
    const length = value.trim().length
    const valid = isValidDailyLogField(value)

    return (
      <div className="flex flex-col gap-1.5" key={field.key}>
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={id}>{field.label}</Label>
          <span
            className={cn(
              'text-xs tabular-nums',
              valid ? 'text-muted-foreground' : 'text-amber-600',
            )}
          >
            {length}/{DAILY_LOG_MIN_LENGTH}
          </span>
        </div>
        <Textarea
          aria-invalid={length > 0 && !valid}
          id={id}
          onChange={(event) => onChange(field.key, event.target.value)}
          placeholder={field.placeholder}
          required={required}
          rows={3}
          value={value}
        />
      </div>
    )
  })
}
