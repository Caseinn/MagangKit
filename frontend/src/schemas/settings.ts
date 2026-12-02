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

export const NtfyConfig = z.object({
  configured: z.boolean(),
  server: z.string(),
  topic: z.string(),
})

export const NtfyInput = z.object({
  server: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || /^https?:\/\/\S+$/.test(value),
      'Alamat server harus diawali http:// atau https://',
    ),
  topic: z
    .string()
    .trim()
    .min(1, 'Topik ntfy wajib diisi')
    .regex(/^[A-Za-z0-9_-]+$/, 'Topik hanya berisi huruf, angka, tanda hubung, atau garis bawah'),
})

export const NtfyErrors = z.object({
  server: z.string().optional(),
  topic: z.string().optional(),
})
