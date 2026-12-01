import { useState } from 'react'

import type { TelegramConfig, TelegramErrors, TelegramInput } from '@/types/settings'

import { validateTelegram } from '@/lib/settings'

interface TelegramForm {
  canSave: boolean
  chatId: string
  errors: TelegramErrors
  save: () => Promise<void>
  toggleVisible: () => void
  token: string
  updateChatId: (value: string) => void
  updateToken: (value: string) => void
  visible: boolean
}

interface UseTelegramFormOptions {
  onSave: (input: TelegramInput) => Promise<unknown>
  telegram: TelegramConfig
}

/** Keeps the Telegram credential draft and reports whether it may be saved. */
export function useTelegramForm({ onSave, telegram }: UseTelegramFormOptions): TelegramForm {
  const [token, setToken] = useState('')
  const [chatId, setChatId] = useState(telegram.chat_id)
  const [visible, setVisible] = useState(false)
  const [dirty, setDirty] = useState(false)

  const updateToken = (value: string) => {
    setToken(value)
    setDirty(true)
  }

  const updateChatId = (value: string) => {
    setChatId(value)
    setDirty(true)
  }

  const save = async () => {
    const result = await onSave({ chat_id: chatId, token })
    if (result) {
      setToken('')
      setDirty(false)
    }
  }

  const errors = validateTelegram({ chat_id: chatId, token }, telegram)

  return {
    canSave: dirty && Object.keys(errors).length === 0,
    chatId,
    errors,
    save,
    toggleVisible: () => setVisible((previous) => !previous),
    token,
    updateChatId,
    updateToken,
    visible,
  }
}
