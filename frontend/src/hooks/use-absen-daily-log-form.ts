import { useState } from 'react'

import type { DailyLogDefaults } from '@/types/attendance-automation'

import { isDailyLogComplete } from '@/lib/attendance-automation'

interface AbsenDailyLogForm {
  canSave: boolean
  dirty: boolean
  save: () => Promise<void>
  texts: DailyLogDefaults
  update: (key: keyof DailyLogDefaults, value: string) => void
}

interface UseAbsenDailyLogFormOptions {
  defaults: DailyLogDefaults
  onSave: (defaults: DailyLogDefaults) => Promise<unknown>
}

/** Keeps the editable daily log draft and reports whether it may be saved. */
export function useAbsenDailyLogForm({
  defaults,
  onSave,
}: UseAbsenDailyLogFormOptions): AbsenDailyLogForm {
  const [texts, setTexts] = useState(defaults)
  const [dirty, setDirty] = useState(false)

  const update = (key: keyof DailyLogDefaults, value: string) => {
    setTexts((current) => ({ ...current, [key]: value }))
    setDirty(true)
  }

  const save = async () => {
    const result = await onSave(texts)
    if (result) {
      setDirty(false)
    }
  }

  return {
    canSave: isDailyLogComplete(texts),
    dirty,
    save,
    texts,
    update,
  }
}
