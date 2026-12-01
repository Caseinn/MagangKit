import { useCallback, useEffect, useState } from 'react'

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

/** Loads remote data once and exposes a reload trigger plus a local replace. */
export function useAsyncData<T>(load: () => Promise<T>, errorMessage: string): AsyncData<T> {
  const [state, setState] = useState<AsyncDataState<T>>({
    data: null,
    error: null,
    isLoading: true,
  })
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let active = true

    load()
      .then((data) => {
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

  const reload = useCallback(() => setRevision((value) => value + 1), [])

  const replace = useCallback((data: T) => {
    setState({ data, error: null, isLoading: false })
  }, [])

  return { ...state, reload, replace }
}
