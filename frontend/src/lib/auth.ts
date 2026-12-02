import type { LoginErrors } from '@/types/auth'

import { LoginRequest } from '@/schemas/auth'

/**
 * Returns one message per credential field that cannot be submitted.
 *
 * The account field accepts either a Siapkerja username or an email address,
 * so only a value that looks like an email is held to email shape.
 */
export function validateCredentials(username: string, password: string): LoginErrors {
  const result = LoginRequest.safeParse({ password, username })
  const errors: LoginErrors = {}
  if (result.success) {
    return errors
  }
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (field === 'username' && !errors.username) {
      errors.username = issue.message
    }
    if (field === 'password' && !errors.password) {
      errors.password = issue.message
    }
  }
  return errors
}
