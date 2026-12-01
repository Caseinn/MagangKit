import { EyeIcon, EyeSlashIcon, SpinnerGapIcon, WarningCircleIcon } from '@phosphor-icons/react'

import type { CredentialStatus } from '@/types/auth'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useLogin } from '@/hooks/use-login'

interface LoginFormProps {
  onAuthenticated: (status: CredentialStatus) => void
}

/** Credential form that submits a Siapkerja account and password. */
export function LoginForm({ onAuthenticated }: LoginFormProps) {
  const {
    errors,
    isSubmitting,
    isVisible,
    message,
    password,
    remember,
    setRemember,
    submit,
    toggleVisibility,
    updatePassword,
    updateUsername,
    username,
  } = useLogin(onAuthenticated)

  return (
    <form className="flex flex-col gap-5" noValidate onSubmit={submit}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="username">Email atau Username</Label>
        <Input
          aria-invalid={Boolean(errors.username)}
          autoCapitalize="none"
          autoComplete="username"
          autoFocus
          id="username"
          onChange={(event) => updateUsername(event.target.value)}
          spellCheck={false}
          value={username}
        />
        {errors.username ? <p className="text-xs text-destructive">{errors.username}</p> : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            aria-invalid={Boolean(errors.password)}
            autoComplete="current-password"
            className="pr-10"
            id="password"
            onChange={(event) => updatePassword(event.target.value)}
            type={isVisible ? 'text' : 'password'}
            value={password}
          />
          <Button
            aria-label={isVisible ? 'Sembunyikan password' : 'Tampilkan password'}
            className="absolute inset-y-0 right-0 rounded-l-none text-muted-foreground hover:bg-transparent"
            onClick={toggleVisibility}
            size="icon"
            type="button"
            variant="ghost"
          >
            {isVisible ? <EyeSlashIcon className="size-4" /> : <EyeIcon className="size-4" />}
          </Button>
        </div>
        {errors.password ? <p className="text-xs text-destructive">{errors.password}</p> : null}
      </div>

      <div className="flex items-center gap-3">
        <Checkbox
          checked={remember}
          id="remember"
          onCheckedChange={(next) => setRemember(next === true)}
        />
        <Label className="text-sm font-normal text-muted-foreground" htmlFor="remember">
          Ingat perangkat ini
        </Label>
      </div>

      {message ? (
        <Alert variant="destructive">
          <WarningCircleIcon />
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}

      <Button disabled={isSubmitting} size="lg" type="submit">
        {isSubmitting ? (
          <>
            <SpinnerGapIcon className="size-4 animate-spin" />
            Menghubungkan
          </>
        ) : (
          'Masuk'
        )}
      </Button>
    </form>
  )
}
