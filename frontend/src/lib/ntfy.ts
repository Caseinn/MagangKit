import type { NtfyErrors, NtfyInput } from '@/types/settings'

import { fieldErrors } from '@/lib/validation'
import { NtfyInput as NtfyInputSchema } from '@/schemas/settings'

/** Returns one message per ntfy field that cannot be saved. */
export function validateNtfy(input: NtfyInput): NtfyErrors {
  const result = NtfyInputSchema.safeParse(input)
  return result.success ? {} : fieldErrors(result.error, ['server', 'topic'])
}
