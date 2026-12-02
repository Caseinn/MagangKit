import { useCallback, useEffect, useRef, useState } from 'react'

import {
  clearPending,
  isStale,
  markStale,
  readCache,
  readFetchedAt,
  readPending,
  writeCache,
  writePending,
} from '@/lib/query-cache'

export interface AsyncData<T> {
  data: null | T
  error: null | string
  isLoading: boolean
  patch: (updater: (data: T) => T) => void
  reload: () => void
  replace: (data: T) => void
}

interface AsyncDataState<T> {
  data: null | T
  error: null | string
  isLoading: boolean
}

/** How stale a cached value must be before a window focus refetches it. */
const REVALIDATE_MIN_MS = 30_000

/**
 * Loads data through a shared stale-while-revalidate cache.
 *
 * A screen that remounts renders the last result immediately instead of
 * flashing a skeleton, while concurrent callers share a single request.
 * ``isLoading`` stays false whenever data exists, so a silent refresh never
 * blanks content. Cached screens revalidate quietly when the window regains
 * focus, ``reload`` refetches without dropping what is on screen, and ``patch``
 * folds a mutation result into the cache without a round trip.
 */
export function useAsyncData<T>(load: () => Promise<T>, errorMessage: string): AsyncData<T> {
  const [state, setState] = useState<AsyncDataState<T>>(() => {
    const cached = readCache<T>(load)
    return cached === undefined
      ? { data: null, error: null, isLoading: true }
      : { data: cached, error: null, isLoading: false }
  })
  const [revision, setRevision] = useState(0)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    let active = true

    const cached = readCache<T>(load)
    const fresh = cached !== undefined && !isStale(load)
    if (fresh) {
      return () => {
        active = false
      }
    }

    const request = readPending<T>(load) ?? track(load)
    request
      .then((data) => {
        writeCache(load, data)
        if (active) {
          setState({ data, error: null, isLoading: false })
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState((current) =>
            current.data === null
              ? {
                  data: null,
                  error: error instanceof Error ? error.message : errorMessage,
                  isLoading: false,
                }
              : current,
          )
        }
      })

    return () => {
      active = false
    }
  }, [errorMessage, load, revision])

  useEffect(() => {
    const revalidate = () => {
      if (document.visibilityState === 'hidden') {
        return
      }
      const fetchedAt = readFetchedAt(load)
      const due =
        isStale(load) || fetchedAt === undefined || Date.now() - fetchedAt >= REVALIDATE_MIN_MS
      if (!due) {
        return
      }
      const request = readPending<T>(load) ?? track(load)
      request
        .then((data) => {
          writeCache(load, data)
          if (mounted.current) {
            setState({ data, error: null, isLoading: false })
          }
        })
        .catch(() => undefined)
    }

    window.addEventListener('focus', revalidate)
    document.addEventListener('visibilitychange', revalidate)
    return () => {
      window.removeEventListener('focus', revalidate)
      document.removeEventListener('visibilitychange', revalidate)
    }
  }, [load])

  const reload = useCallback(() => {
    markStale(load)
    setState((current) =>
      current.data === null
        ? { data: null, error: null, isLoading: true }
        : { ...current, error: null },
    )
    setRevision((value) => value + 1)
  }, [load])

  const replace = useCallback(
    (data: T) => {
      writeCache(load, data)
      setState({ data, error: null, isLoading: false })
    },
    [load],
  )

  const patch = useCallback(
    (updater: (data: T) => T) => {
      const current = readCache<T>(load)
      if (current === undefined) {
        return
      }
      const next = updater(current)
      writeCache(load, next)
      setState((state_) => (state_.data === null ? state_ : { ...state_, data: next }))
    },
    [load],
  )

  return { ...state, patch, reload, replace }
}

/** Runs a loader and shares its promise with concurrent mounts. */
function track<T>(load: () => Promise<T>): Promise<T> {
  const promise = load().finally(() => clearPending(load))
  writePending(load, promise)
  return promise
}
