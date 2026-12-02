import { useState } from 'react'
import { toast } from 'sonner'

import { clearCredentials } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'
import { endSession } from '@/lib/session-events'

interface ClearCredentialState {
  clear: () => Promise<boolean>
  isClearing: boolean
}

/** Removes the stored Siapkerja credential and ends the session. */
export function useClearCredential(): ClearCredentialState {
  const [isClearing, setIsClearing] = useState(false)

  const clear = async (): Promise<boolean> => {
    setIsClearing(true)
    try {
      await clearCredentials()
      endSession()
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
