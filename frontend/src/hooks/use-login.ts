import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'

import type { CredentialStatus, LoginErrors } from '@/types/auth'

import { login } from '@/lib/api-client'
import { validateCredentials } from '@/lib/auth'
import { errorMessage } from '@/lib/error'

interface LoginState {
  errors: LoginErrors
  isSubmitting: boolean
  isVisible: boolean
  message: null | string
  password: string
  remember: boolean
  setRemember: (remember: boolean) => void
  submit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  toggleVisibility: () => void
  updatePassword: (value: string) => void
  updateUsername: (value: string) => void
  username: string
}

/**
 * Owns the Siapkerja login form and reports the outcome.
 *
 * Field errors are returned so the form can mark the offending input, while a
 * rejected login is surfaced as a message above the button.
 */
export function useLogin(onSuccess: (status: CredentialStatus) => void): LoginState {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [isVisible, setIsVisible] = useState(false)
  const [errors, setErrors] = useState<LoginErrors>({})
  const [message, setMessage] = useState<null | string>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fieldErrors = validateCredentials(username, password)
    setErrors(fieldErrors)
    setMessage(null)
    if (Object.keys(fieldErrors).length > 0) {
      return
    }

    setIsSubmitting(true)
    try {
      const status = await login({ password, remember, username })
      toast.success('Kredensial Siapkerja tersimpan')
      onSuccess(status)
    } catch (error) {
      setMessage(errorMessage(error, 'Login Siapkerja gagal'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    errors,
    isSubmitting,
    isVisible,
    message,
    password,
    remember,
    setRemember,
    submit,
    toggleVisibility: () => setIsVisible((previous) => !previous),
    updatePassword: setPassword,
    updateUsername: setUsername,
    username,
  }
}
