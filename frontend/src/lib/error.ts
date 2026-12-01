/** Returns an error's message or a fallback for a non-Error throw. */
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}
