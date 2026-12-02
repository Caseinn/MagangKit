/**
 * A tiny stale-while-revalidate cache for one-shot loaders.
 *
 * Hooks that load remote data keep their state in this module instead of in a
 * component, so remounting a screen (for example after navigating away and
 * back) renders the cached result immediately instead of flashing a skeleton.
 * Every entry remembers when it was stored and whether it is stale. A mutation
 * marks every entry stale instead of deleting them, so screens keep painting
 * the last result while they refetch quietly in the background.
 */

interface CacheEntry<T> {
  fetchedAt: number
  stale: boolean
  value: T
}

const store = new Map<unknown, CacheEntry<unknown>>()
const pending = new Map<unknown, Promise<unknown>>()

/** Drops every cached value and in-flight request. */
export function clearCache(): void {
  store.clear()
  pending.clear()
}

/** Removes an in-flight request for a loader once it settles. */
export function clearPending(key: unknown): void {
  pending.delete(key)
}

/** Returns whether a loader's cached value needs a background refetch. */
export function isStale(key: unknown): boolean {
  const entry = store.get(key)
  return entry ? entry.stale : true
}

/** Marks every cached value stale so screens refetch without losing their paint. */
export function markAllStale(): void {
  for (const entry of store.values()) {
    entry.stale = true
  }
}

/** Marks a loader's cached value stale so the next read refetches it. */
export function markStale(key: unknown): void {
  const entry = store.get(key)
  if (entry) {
    entry.stale = true
  }
}

/**
 * Loads a value ahead of the screen that needs it and stores it in the cache.
 *
 * A later `useAsyncData` mount reads the cached value and renders immediately
 * instead of flashing a skeleton. The result is shared with concurrent mounts,
 * so calling this twice never fires the loader twice. The returned promise
 * rejects when the loader rejects; callers decide whether that matters.
 */
export function prefetch<T>(load: () => Promise<T>): Promise<T> {
  const cached = readCache<T>(load)
  if (cached !== undefined) {
    return Promise.resolve(cached)
  }
  const pending = readPending<T>(load)
  if (pending !== undefined) {
    return pending
  }
  const promise = load()
    .then((value) => {
      writeCache(load, value)
      return value
    })
    .finally(() => clearPending(load))
  promise.catch(() => undefined)
  writePending(load, promise)
  return promise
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
  store.set(key, { fetchedAt: Date.now(), stale: false, value })
}

/** Registers an in-flight request for a loader. */
export function writePending<T>(key: unknown, value: Promise<T>): void {
  pending.set(key, value)
}
