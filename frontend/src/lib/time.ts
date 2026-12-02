import { ClockTime } from '@/schemas/primitives'

/** Reports whether a value is a valid 24-hour ``HH:MM`` clock time. */
export function isValidTime(value: string): boolean {
  return ClockTime.safeParse(value).success
}

/** Strips everything but digits and colons, then caps the result at ``HH:MM``. */
export function sanitizeTimeInput(value: string): string {
  return value.replace(/[^0-9:]/g, '').slice(0, 5)
}
