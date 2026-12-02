import type { TelegramConfig, TelegramErrors, TelegramInput } from '@/types/settings'

import { TelegramInput as TelegramInputSchema } from '@/schemas/settings'

/**
 * Returns one message per Telegram field that cannot be saved.
 *
 * A stored token is left blank in the form and only replaced when the user
 * types a new one, so a blank token is allowed once a token already exists.
 */
export function validateTelegram(input: TelegramInput, current: TelegramConfig): TelegramErrors {
  const errors: TelegramErrors = {}
  const result = TelegramInputSchema.safeParse(input)
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path[0]
      if (field === 'chat_id' && !errors.chat_id) {
        errors.chat_id = issue.message
      }
      if (field === 'token' && !errors.token) {
        errors.token = issue.message
      }
    }
  }

  if (!input.token.trim() && !current.configured && !errors.token) {
    errors.token = 'Token bot Telegram wajib diisi'
  }

  return errors
}
