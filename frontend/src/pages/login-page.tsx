import type { CredentialStatus } from '@/types/auth'

import { AuthPanel } from '@/components/auth/auth-panel'
import { LoginForm } from '@/components/auth/login-form'
import { BrandMark } from '@/components/shared/brand-mark'

interface LoginPageProps {
  onAuthenticated: (status: CredentialStatus) => void
}

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <AuthPanel className="hidden flex-col justify-between bg-primary p-10 lg:flex xl:p-16" />

      <div className="flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="flex w-full max-w-sm flex-col gap-8">
          <BrandMark className="lg:hidden" />

          <div className="flex flex-col gap-1.5">
            <h2 className="text-2xl font-semibold">Masuk ke MagangHub</h2>
            <p className="text-sm text-muted-foreground">
              Gunakan akun Siapkerja yang sama dengan portal Kemnaker.
            </p>
          </div>

          <LoginForm onAuthenticated={onAuthenticated} />
        </div>
      </div>
    </div>
  )
}
