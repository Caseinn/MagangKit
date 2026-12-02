import { useState } from 'react'

import { logout } from '@/lib/api-client'
import { endSession } from '@/lib/session-events'

interface LogoutState {
  isLoggingOut: boolean
  signOut: () => Promise<void>
}

/** Ends the current app session and returns to the login screen. */
export function useLogout(): LogoutState {
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const signOut = async (): Promise<void> => {
    setIsLoggingOut(true)
    try {
      await logout()
    } finally {
      endSession()
    }
  }

  return { isLoggingOut, signOut }
}
