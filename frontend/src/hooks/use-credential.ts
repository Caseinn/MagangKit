import type { CredentialStatus } from '@/types/auth'

import { type AsyncData, useAsyncData } from '@/hooks/use-async-data'
import { fetchCredential } from '@/lib/api-client'

/** Loads the credential the headless automation signs in with. */
export function useCredential(): AsyncData<CredentialStatus> {
  return useAsyncData(fetchCredential, 'Gagal Memuat Kredensial')
}
