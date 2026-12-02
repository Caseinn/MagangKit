import { KeyIcon } from '@phosphor-icons/react'

import type { LoginResult } from '@/types/auth'

import { AuthCard } from '@/components/auth/auth-card'
import { LoginForm } from '@/components/auth/login-form'
import { BrandMark } from '@/components/shared/brand-mark'
import { useDocumentMeta } from '@/hooks/use-document-meta'
import { LOGIN_DESCRIPTION } from '@/lib/document-meta'

interface LoginPageProps {
  onAuthenticated: (result: LoginResult) => void
}

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  useDocumentMeta('Masuk', LOGIN_DESCRIPTION)

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <AuthCard className="hidden flex-col justify-between bg-primary p-10 lg:flex xl:p-16" />

      <div className="flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="flex w-full max-w-sm flex-col gap-8">
          <BrandMark className="lg:hidden" />

          <div className="flex flex-col gap-1.5">
            <h2 className="text-2xl font-semibold">Masuk Ke MagangHub</h2>
            <p className="text-sm text-muted-foreground">
              Pakai Akun Siapkerja Yang Sama Dengan Portal Kemnaker.
            </p>
          </div>

          <LoginForm onAuthenticated={onAuthenticated} />

          <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <KeyIcon className="size-3.5 shrink-0" weight="bold" />
            Kredensial Tersimpan Lokal Di Perangkat Ini.
          </p>
        </div>
      </div>
    </div>
  )
}
