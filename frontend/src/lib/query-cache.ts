/**
 * A tiny shared cache for one-shot loaders.
 *
 * Hooks that load remote data keep their state in this module instead of in a
 * component, so remounting a screen (for example after navigating away and
 * back) renders the cached result immediately instead of flashing a skeleton
 * and refetching. Every entry remembers when it was stored so a screen can
 * revalidate quietly when the window regains focus. The HTTP layer clears the
 * whole cache after a mutation so the next read reflects the change.
 */

interface CacheEntry<T> {
  fetchedAt: number
  value: T
}

const store = new Map<unknown, CacheEntry<unknown>>()
const pending = new Map<unknown, Promise<unknown>>()
let generation = 0

/** Returns a counter that changes whenever the cache is cleared. */
export function cacheGeneration(): number {
  return generation
}

/** Clears every cached value and bumps the generation. */
export function clearCache(): void {
  store.clear()
  generation += 1
}

/** Removes an in-flight request for a loader once it settles. */
export function clearPending(key: unknown): void {
  pending.delete(key)
}

/** Drops a loader's cached value so the next mount refetches it. */
export function dropCache(key: unknown): void {
  store.delete(key)
}

/** Returns the cached value for a loader, or undefined when it is not cached. */
export function readCache<T>(key: unknown): T | undefined {
  const entry = store.get(key)
  return entry ? (entry.value as T) : undefined
}

/** Returns when a loader's cached value was stored, or undefined when uncached. */
export function readFetchedAt(key: unknown): number | undefined {
  return store.get(key)?.fetchedAt
}

/** Returns the in-flight request for a loader, or undefined. */
export function readPending<T>(key: unknown): Promise<T> | undefined {
  return pending.get(key) as Promise<T> | undefined
}

/** Stores a loader's value and when it was fetched. */
export function writeCache<T>(key: unknown, value: T): void {
  store.set(key, { fetchedAt: Date.now(), value })
}

/** Registers an in-flight request for a loader. */
export function writePending<T>(key: unknown, value: Promise<T>): void {
  pending.set(key, value)
}
