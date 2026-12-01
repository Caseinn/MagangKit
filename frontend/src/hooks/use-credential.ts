import { useCallback, useEffect, useState } from 'react'

import type { CredentialStatus } from '@/types/auth'

import { fetchCredentialStatus, readCredentialStatus } from '@/lib/api-client'

interface CredentialState {
  isLoading: boolean
  markConfigured: (status: CredentialStatus) => void
  status: CredentialStatus
}

const UNKNOWN: CredentialStatus = { configured: false, username: '' }

/**
 * Reads whether a Siapkerja credential is already stored.
 *
 * The status is seeded from what is known at startup so the shell never
 * flashes a skeleton on reload when the answer is already in local storage.
 */
export function useCredential(): CredentialState {
  const [status, setStatus] = useState<CredentialStatus>(() => {
    try {
      return readCredentialStatus()
    } catch {
      return UNKNOWN
    }
  })
  const [isLoading, setIsLoading] = useState(false)

  const markConfigured = useCallback((next: CredentialStatus) => {
    setStatus(next)
  }, [])

  useEffect(() => {
    let active = true

    fetchCredentialStatus()
      .then((next) => {
        if (active) {
          setStatus(next)
          setIsLoading(false)
        }
      })
      .catch(() => {
        if (active) {
          setStatus(UNKNOWN)
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  return { isLoading, markConfigured, status }
}
