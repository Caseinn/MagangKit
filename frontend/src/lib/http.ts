import { markAllStale } from '@/lib/query-cache'
import { endSession } from '@/lib/session-events'

/** Base path the App API is served under. */
const API_BASE = import.meta.env.VITE_API_BASE ?? '/api'

interface RequestOptions {
  body?: unknown
  method?: 'DELETE' | 'GET' | 'POST' | 'PUT'
}

const inFlight = new Map<string, Promise<unknown>>()

/** Sends a request to the App API and returns the raw JSON response. */
export async function request(path: string, options: RequestOptions = {}): Promise<unknown> {
  const method = options.method ?? 'GET'
  if (method !== 'GET') {
    const value = await send(path, options)
    markAllStale()
    return value
  }

  const pending = inFlight.get(path)
  if (pending) {
    return pending
  }

  const promise = send(path, options).finally(() => inFlight.delete(path))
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
    if (response.status === 401 && path !== '/login') {
      endSession()
    }
    throw new Error(await errorFrom(response))
  }
  if (response.status === 204) {
    return null
  }
  return response.json()
}
