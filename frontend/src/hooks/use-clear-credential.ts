import { useState } from 'react'

import { clearCredentials } from '@/lib/api-client'

interface ClearCredentialState {
  clear: () => Promise<boolean>
  isClearing: boolean
}

/**
 * Removes the stored Siapkerja credential.
 *
 * A successful clear cannot restore the Panel on its own, so the caller decides
 * what happens next through ``onCleared``.
 */
export function useClearCredential(onCleared?: () => void): ClearCredentialState {
  const [isClearing, setIsClearing] = useState(false)

  const clear = async (): Promise<boolean> => {
    setIsClearing(true)
    try {
      await clearCredentials()
      onCleared?.()
      return true
    } finally {
      setIsClearing(false)
    }
  }

  return { clear, isClearing }
}
