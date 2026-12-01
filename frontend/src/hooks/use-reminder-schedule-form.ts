import { useState } from 'react'

import { isValidTime, sanitizeTimeInput } from '@/lib/time'

export interface ReminderDraftRow {
  id: number
  value: string
}

interface ReminderScheduleForm {
  add: () => void
  allValid: boolean
  dirty: boolean
  remove: (id: number) => void
  rows: ReminderDraftRow[]
  save: () => Promise<void>
  update: (id: number, value: string) => void
}

let nextRowId = 0

/** Keeps the editable reminder times and their dirty state. */
export function useReminderScheduleForm(
  times: string[],
  onSave: (times: string[]) => Promise<unknown>,
): ReminderScheduleForm {
  const [rows, setRows] = useState<ReminderDraftRow[]>(() => initialRows(times))
  const [dirty, setDirty] = useState(false)

  const update = (id: number, value: string) => {
    const cleaned = sanitizeTimeInput(value)
    setRows((current) => current.map((row) => (row.id === id ? { ...row, value: cleaned } : row)))
    setDirty(true)
  }

  const add = () => {
    setRows((current) => [...current, { id: nextRowId++, value: '16:00' }])
    setDirty(true)
  }

  const remove = (id: number) => {
    setRows((current) => current.filter((row) => row.id !== id))
    setDirty(true)
  }

  const save = async () => {
    const sorted = [...rows].sort((left, right) => left.value.localeCompare(right.value))
    setRows(sorted)
    const result = await onSave(sorted.map((row) => row.value))
    if (result) {
      setDirty(false)
    }
  }

  return {
    add,
    allValid: rows.length > 0 && rows.every((row) => isValidTime(row.value)),
    dirty,
    remove,
    rows,
    save,
    update,
  }
}

function initialRows(times: string[]): ReminderDraftRow[] {
  return [...times].sort().map((value) => ({ id: nextRowId++, value }))
}
