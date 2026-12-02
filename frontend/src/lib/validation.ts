import type { ZodError } from 'zod'

/** Returns the first error message per listed field from a failed zod parse. */
export function fieldErrors(error: ZodError, fields: readonly string[]): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    const field = String(issue.path[0])
    if (fields.includes(field) && !errors[field]) {
      errors[field] = issue.message
    }
  }
  return errors
}
