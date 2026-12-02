import { clearCache } from '@/lib/query-cache'

type SessionEndedListener = () => void

const listeners = new Set<SessionEndedListener>()

/**
 * Ends the session locally: drops every cached value, then tells React to
 * return to the login screen.
 *
 * Callers only need this one call; cache cleanup is not repeated at each call
 * site.
 */
export function endSession(): void {
  clearCache()
  for (const listener of listeners) {
    listener()
  }
}

/** Registers a listener called when the session ends. Returns the unsubscribe. */
export function subscribeSessionEnded(listener: SessionEndedListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
