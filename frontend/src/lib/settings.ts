import type { TelegramConfig, TelegramErrors, TelegramInput } from '@/types/settings'

import { fieldErrors } from '@/lib/validation'
import { TelegramInput as TelegramInputSchema } from '@/schemas/settings'

/**
 * Returns one message per Telegram field that cannot be saved.
 *
 * A stored token is left blank in the form and only replaced when the user
 * types a new one, so a blank token is allowed once a token already exists.
 */
export function validateTelegram(input: TelegramInput, current: TelegramConfig): TelegramErrors {
  const result = TelegramInputSchema.safeParse(input)
  const errors: TelegramErrors = result.success
    ? {}
    : fieldErrors(result.error, ['chat_id', 'token'])

  if (!input.token.trim() && !current.configured && !errors.token) {
    errors.token = 'Token bot Telegram wajib diisi'
  }

  return errors
}
