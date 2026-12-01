import { type FormEvent, useState } from 'react'

import type { ManualAbsenTexts } from '@/types/attendance-automation'

import { useSubmitManualAbsen } from '@/hooks/use-submit-manual-absen'
import { isDailyLogComplete } from '@/lib/attendance-automation'

const EMPTY_TEXTS: ManualAbsenTexts = {
  activity_log: '',
  lesson_learned: '',
  obstacles: '',
}

interface ManualAbsenForm {
  canSubmit: boolean
  isSubmitting: boolean
  submit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  texts: ManualAbsenTexts
  update: (key: keyof ManualAbsenTexts, value: string) => void
}

/** Keeps the manual attendance draft and submits it when every field is valid. */
export function useManualAbsenForm(onSubmitted: () => void): ManualAbsenForm {
  const [texts, setTexts] = useState<ManualAbsenTexts>(EMPTY_TEXTS)
  const { isSubmitting, submit } = useSubmitManualAbsen()

  const canSubmit = isDailyLogComplete(texts)

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSubmit) {
      return
    }
    if (await submit(texts)) {
      onSubmitted()
    }
  }

  const update = (key: keyof ManualAbsenTexts, value: string) => {
    setTexts((current) => ({ ...current, [key]: value }))
  }

  return { canSubmit, isSubmitting, submit: submitForm, texts, update }
}
