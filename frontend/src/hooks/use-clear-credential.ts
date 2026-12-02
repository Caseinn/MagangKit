import { useState } from 'react'
import { toast } from 'sonner'

import { clearCredentials } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface ClearCredentialState {
  clear: () => Promise<boolean>
  isClearing: boolean
}

/**
 * Removes the stored Siapkerja credential.
 *
 * A successful clear cannot restore the app on its own, so the caller decides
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
    } catch (error) {
      toast.error(errorMessage(error, 'Gagal Menghapus Kredensial'))
      return false
    } finally {
      setIsClearing(false)
    }
  }

  return { clear, isClearing }
}
