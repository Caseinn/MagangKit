import { z } from 'zod'

export const CredentialStatus = z.object({
  configured: z.boolean(),
  username: z.string(),
})

export const SessionStatus = z.object({
  authenticated: z.boolean(),
  username: z.string(),
})

export const LoginResult = z.object({
  name: z.string(),
  username: z.string(),
})

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const LoginRequest = z.object({
  password: z.string().min(1, 'Password wajib diisi'),
  username: z
    .string()
    .trim()
    .min(1, 'Email atau username wajib diisi')
    .refine(
      (value) => !value.includes('@') || EMAIL_PATTERN.test(value),
      'Format email tidak valid',
    ),
})

export const LoginErrors = z.object({
  password: z.string().optional(),
  username: z.string().optional(),
})
