import { useCallback, useEffect, useRef, useState } from 'react'

import {
  cacheGeneration,
  clearPending,
  dropCache,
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
 * Loads data through a shared cache so a screen that remounts renders the last
 * result immediately instead of flashing a skeleton, while concurrent callers
 * share a single request. Cached screens revalidate quietly when the window
 * regains focus, and ``reload`` bypasses the cache to refetch.
 */
export function useAsyncData<T>(load: () => Promise<T>, errorMessage: string): AsyncData<T> {
  const [state, setState] = useState<AsyncDataState<T>>(() => {
    const cached = readCache<T>(load)
    return cached === undefined
      ? { data: null, error: null, isLoading: true }
      : { data: cached, error: null, isLoading: false }
  })
  const [revision, setRevision] = useState(0)
  const generation = useRef(cacheGeneration())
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
    if (cached !== undefined && generation.current === cacheGeneration()) {
      return () => {
        active = false
      }
    }
    generation.current = cacheGeneration()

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
          setState({
            data: null,
            error: error instanceof Error ? error.message : errorMessage,
            isLoading: false,
          })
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
      if (fetchedAt === undefined || Date.now() - fetchedAt < REVALIDATE_MIN_MS) {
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
    dropCache(load)
    setState((current) => ({ ...current, error: null, isLoading: true }))
    setRevision((value) => value + 1)
  }, [load])

  const replace = useCallback(
    (data: T) => {
      writeCache(load, data)
      setState({ data, error: null, isLoading: false })
    },
    [load],
  )

  return { ...state, reload, replace }
}

/** Runs a loader and shares its promise with concurrent mounts. */
function track<T>(load: () => Promise<T>): Promise<T> {
  const promise = load().finally(() => clearPending(load))
  writePending(load, promise)
  return promise
}
