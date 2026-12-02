import { useState } from 'react'

import type { NtfyConfig, NtfyErrors, NtfyInput } from '@/types/settings'

import { validateNtfy } from '@/lib/ntfy'

interface NtfyForm {
  canSave: boolean
  errors: NtfyErrors
  save: () => Promise<void>
  server: string
  topic: string
  updateServer: (value: string) => void
  updateTopic: (value: string) => void
}

interface UseNtfyFormOptions {
  ntfy: NtfyConfig
  onSave: (input: NtfyInput) => Promise<unknown>
}

/** Keeps the ntfy draft and reports whether it may be saved. */
export function useNtfyForm({ ntfy, onSave }: UseNtfyFormOptions): NtfyForm {
  const [server, setServer] = useState(ntfy.server)
  const [topic, setTopic] = useState(ntfy.topic)
  const [dirty, setDirty] = useState(false)

  const updateServer = (value: string) => {
    setServer(value)
    setDirty(true)
  }

  const updateTopic = (value: string) => {
    setTopic(value)
    setDirty(true)
  }

  const save = async () => {
    const result = await onSave({ server, topic })
    if (result) {
      setDirty(false)
    }
  }

  const errors = validateNtfy({ server, topic })

  return {
    canSave: dirty && Object.keys(errors).length === 0,
    errors,
    save,
    server,
    topic,
    updateServer,
    updateTopic,
  }
}
