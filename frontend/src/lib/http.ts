import { clearCache } from '@/lib/query-cache'

/** Base path the App API is served under. */
const API_BASE = import.meta.env.VITE_API_BASE ?? '/api'

/** How long a cached GET stays fresh before the next call refetches. */
const CACHE_TTL_MS = 5000

interface CacheEntry {
  expiresAt: number
  value: unknown
}

interface RequestOptions {
  body?: unknown
  method?: 'DELETE' | 'GET' | 'POST' | 'PUT'
}

const cache = new Map<string, CacheEntry>()
const inFlight = new Map<string, Promise<unknown>>()

/** Clears cached GET responses, optionally only those under a path prefix. */
export function invalidate(prefix = ''): void {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) {
      cache.delete(key)
    }
  }
}

/** Sends a request to the App API and returns the raw JSON response. */
export async function request(path: string, options: RequestOptions = {}): Promise<unknown> {
  const method = options.method ?? 'GET'
  if (method !== 'GET') {
    const value = await send(path, options)
    cache.clear()
    clearCache()
    return value
  }

  const cached = cache.get(path)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value
  }

  const pending = inFlight.get(path)
  if (pending) {
    return pending
  }

  const promise = send(path, options)
    .then((value) => {
      cache.set(path, { expiresAt: Date.now() + CACHE_TTL_MS, value })
      return value
    })
    .finally(() => inFlight.delete(path))
  inFlight.set(path, promise)
  return promise
}

/** Reads the error message the App API reports for a failed request. */
async function errorFrom(response: Response): Promise<string> {
  const parsed = await response
    .json()
    .then((value) => value as { detail?: unknown; error?: unknown })
    .catch(() => null)
  const detail = parsed?.detail ?? parsed?.error
  if (typeof detail === 'string') {
    return detail
  }
  if (Array.isArray(detail)) {
    const firstField = detail.find((item) => item && typeof item === 'object' && 'loc' in item)
    if (firstField) {
      const field = Array.isArray(firstField.loc) ? firstField.loc.at(-1) : null
      const message = 'msg' in firstField ? String(firstField.msg) : ''
      return field ? `${field}: ${message}` : message || 'Permintaan tidak valid'
    }
  }
  return `Permintaan gagal (HTTP ${response.status})`
}

/** Performs the fetch and surface network or API errors as thrown errors. */
async function send(path: string, options: RequestOptions): Promise<unknown> {
  const response = await fetch(`${API_BASE}${path}`, {
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
    method: options.method ?? 'GET',
  })
  if (!response.ok) {
    throw new Error(await errorFrom(response))
  }
  if (response.status === 204) {
    return null
  }
  return response.json()
}
