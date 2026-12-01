import type { LoginErrors } from '@/types/auth'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Returns one message per credential field that cannot be submitted.
 *
 * The account field accepts either a Siapkerja username or an email address,
 * so only a value that looks like an email is held to email shape.
 */
export function validateCredentials(username: string, password: string): LoginErrors {
  const errors: LoginErrors = {}
  const account = username.trim()

  if (!account) {
    errors.username = 'Email atau username wajib diisi'
  } else if (account.includes('@') && !EMAIL_PATTERN.test(account)) {
    errors.username = 'Format email tidak valid'
  }

  if (!password) {
    errors.password = 'Password wajib diisi'
  }

  return errors
}
