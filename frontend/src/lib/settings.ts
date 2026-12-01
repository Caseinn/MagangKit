import type { TelegramConfig, TelegramErrors, TelegramInput } from '@/types/settings'

const CHAT_ID_PATTERN = /^-?\d+$/
const TOKEN_PATTERN = /^\d+:[\w-]+$/

/**
 * Returns one message per Telegram field that cannot be saved.
 *
 * A stored token is left blank in the form and only replaced when the user
 * types a new one, so a blank token is allowed once a token already exists.
 */
export function validateTelegram(input: TelegramInput, current: TelegramConfig): TelegramErrors {
  const errors: TelegramErrors = {}
  const token = input.token.trim()
  const chatId = input.chat_id.trim()

  if (!token && !current.configured) {
    errors.token = 'Token bot Telegram wajib diisi'
  } else if (token && !TOKEN_PATTERN.test(token)) {
    errors.token = 'Format token tidak valid, contoh 123456:ABC-DEF'
  }

  if (!chatId) {
    errors.chat_id = 'Chat id Telegram wajib diisi'
  } else if (!CHAT_ID_PATTERN.test(chatId)) {
    errors.chat_id = 'Chat id hanya berisi angka, boleh diawali tanda minus'
  }

  return errors
}
