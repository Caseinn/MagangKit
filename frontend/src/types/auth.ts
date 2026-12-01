/** Credential state stored for the Siapkerja account. */
export interface CredentialStatus {
  configured: boolean
  username: string
}

/** Field errors returned when a login submission is rejected before sending. */
export interface LoginErrors {
  password?: string
  username?: string
}

/** Credential pair submitted from the login form. */
export interface LoginRequest {
  password: string
  remember: boolean
  username: string
}
