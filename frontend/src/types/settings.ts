import type { z } from 'zod'

import type {
  NtfyConfig as NtfyConfigSchema,
  NtfyErrors as NtfyErrorsSchema,
  NtfyInput as NtfyInputSchema,
  TelegramConfig as TelegramConfigSchema,
  TelegramErrors as TelegramErrorsSchema,
  TelegramInput as TelegramInputSchema,
} from '@/schemas/settings'

export type NtfyConfig = z.infer<typeof NtfyConfigSchema>

export type NtfyErrors = z.infer<typeof NtfyErrorsSchema>

export type NtfyInput = z.infer<typeof NtfyInputSchema>

export type TelegramConfig = z.infer<typeof TelegramConfigSchema>

export type TelegramErrors = z.infer<typeof TelegramErrorsSchema>

export type TelegramInput = z.infer<typeof TelegramInputSchema>
