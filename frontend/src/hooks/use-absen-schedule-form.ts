import { useState } from 'react'

import { isValidTime, sanitizeTimeInput } from '@/lib/time'

interface AbsenScheduleForm {
  dirty: boolean
  invalid: boolean
  save: () => Promise<void>
  update: (next: string) => void
  valid: boolean
  value: string
}

interface UseAbsenScheduleFormOptions {
  initial: string
  onSave: (time: string) => Promise<unknown>
}

/** Keeps the clock-in draft and its dirty state for the schedule card. */
export function useAbsenScheduleForm({
  initial,
  onSave,
}: UseAbsenScheduleFormOptions): AbsenScheduleForm {
  const [value, setValue] = useState(initial)
  const [dirty, setDirty] = useState(false)

  const update = (next: string) => {
    setValue(sanitizeTimeInput(next))
    setDirty(true)
  }

  const save = async () => {
    const result = await onSave(value)
    if (result) {
      setDirty(false)
    }
  }

  return {
    dirty,
    invalid: value.trim() !== '' && !isValidTime(value),
    save,
    update,
    valid: isValidTime(value),
    value,
  }
}
