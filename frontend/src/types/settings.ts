import type { z } from 'zod'

import type {
  TelegramConfig as TelegramConfigSchema,
  TelegramErrors as TelegramErrorsSchema,
  TelegramInput as TelegramInputSchema,
} from '@/schemas/settings'

export type TelegramConfig = z.infer<typeof TelegramConfigSchema>

export type TelegramErrors = z.infer<typeof TelegramErrorsSchema>

export type TelegramInput = z.infer<typeof TelegramInputSchema>
