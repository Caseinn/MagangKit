const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

/** Reports whether a value is a valid 24-hour ``HH:MM`` clock time. */
export function isValidTime(value: string): boolean {
  return TIME_PATTERN.test(value.trim())
}

/** Strips everything but digits and colons, then caps the result at ``HH:MM``. */
export function sanitizeTimeInput(value: string): string {
  return value.replace(/[^0-9:]/g, '').slice(0, 5)
}
