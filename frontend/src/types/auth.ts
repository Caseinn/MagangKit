import type { z } from 'zod'

import type {
  CredentialStatus as CredentialStatusSchema,
  LoginErrors as LoginErrorsSchema,
  LoginRequest as LoginRequestSchema,
  LoginResult as LoginResultSchema,
  SessionStatus as SessionStatusSchema,
} from '@/schemas/auth'

export type CredentialStatus = z.infer<typeof CredentialStatusSchema>

export type LoginErrors = z.infer<typeof LoginErrorsSchema>

export type LoginRequest = z.infer<typeof LoginRequestSchema>

export type LoginResult = z.infer<typeof LoginResultSchema>

export type SessionStatus = z.infer<typeof SessionStatusSchema>
