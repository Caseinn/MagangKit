import { useCallback, useEffect, useState } from 'react'

import type { SessionStatus } from '@/types/auth'

import { fetchSession } from '@/lib/api-client'
import { subscribeSessionEnded } from '@/lib/session-events'

interface SessionState {
  authenticated: boolean
  isLoading: boolean
  markAuthenticated: (username: string) => void
  username: string
}

const ANONYMOUS: SessionStatus = { authenticated: false, username: '' }

/**
 * Reads whether the app is authenticated for this launch.
 *
 * The server is the source of truth: the status starts unknown and stays
 * anonymous only after `GET /api/session` answers, so a browser refresh never
 * drops a still-active session. A backend restart clears the in-memory session
 * by design, and any request rejected with 401 ends the session immediately.
 */
export function useSession(): SessionState {
  const [status, setStatus] = useState<SessionStatus>(ANONYMOUS)
  const [isLoading, setIsLoading] = useState(true)

  const markAuthenticated = useCallback((username: string) => {
    setStatus({ authenticated: true, username })
  }, [])

  useEffect(() => {
    let active = true

    fetchSession()
      .then((next) => {
        if (active) {
          setStatus(next)
          setIsLoading(false)
        }
      })
      .catch(() => {
        if (active) {
          setStatus(ANONYMOUS)
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    return subscribeSessionEnded(() => {
      setStatus(ANONYMOUS)
    })
  }, [])

  return {
    authenticated: status.authenticated,
    isLoading,
    markAuthenticated,
    username: status.username,
  }
}
