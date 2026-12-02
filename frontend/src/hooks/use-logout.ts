import { useState } from 'react'

import { logout } from '@/lib/api-client'

interface LogoutState {
  isLoggingOut: boolean
  signOut: () => Promise<void>
}

/** Ends the current app session and reloads into the login screen. */
export function useLogout(): LogoutState {
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const signOut = async (): Promise<void> => {
    setIsLoggingOut(true)
    try {
      await logout()
    } finally {
      window.location.assign('/login')
    }
  }

  return { isLoggingOut, signOut }
}
