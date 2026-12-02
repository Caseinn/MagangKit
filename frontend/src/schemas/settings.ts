import { z } from 'zod'

export const TelegramConfig = z.object({
  chat_id: z.string(),
  configured: z.boolean(),
  token_hint: z.string(),
})

export const TelegramInput = z.object({
  chat_id: z
    .string()
    .trim()
    .min(1, 'Chat ID Telegram wajib diisi')
    .regex(/^-?\d+$/, 'Chat ID hanya berisi angka, boleh diawali tanda minus'),
  token: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || /^\d+:[\w-]+$/.test(value),
      'Format token tidak valid, contoh 123456:ABC-DEF',
    ),
})

export const TelegramErrors = z.object({
  chat_id: z.string().optional(),
  token: z.string().optional(),
})
