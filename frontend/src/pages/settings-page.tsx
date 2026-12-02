import { SettingsCredentialCard } from '@/components/settings/settings-credential-card'
import { SettingsSkeleton } from '@/components/settings/settings-skeleton'
import { SettingsTelegramCard } from '@/components/settings/settings-telegram-card'
import { SettingsWindowsCard } from '@/components/settings/settings-windows-card'
import { ErrorState } from '@/components/shared/error-state'
import { useChannelToggle } from '@/hooks/use-channel-toggle'
import { useClearCredential } from '@/hooks/use-clear-credential'
import { useCredential } from '@/hooks/use-credential'
import { useReminder } from '@/hooks/use-reminder'
import { useSettings } from '@/hooks/use-settings'
import { useTestReminder } from '@/hooks/use-test-reminder'
import { useUpdateTelegram } from '@/hooks/use-update-telegram'

export function SettingsPage() {
  const settings = useSettings()
  const credential = useCredential()
  const reminder = useReminder()
  const { pendingId, send } = useTestReminder()
  const { isToggling, toggle } = useChannelToggle(reminder.replace)
  const { clear, isClearing } = useClearCredential(() => window.location.reload())
  const {
    clear: clearTelegram,
    isClearing: isClearingTelegram,
    isSaving,
    save,
  } = useUpdateTelegram(settings.replace)

  if (settings.isLoading || credential.isLoading || reminder.isLoading) {
    return <SettingsSkeleton />
  }

  if (settings.error || !settings.data) {
    return <ErrorState message={settings.error ?? 'Gagal Memuat Pengaturan'} />
  }

  if (credential.error || !credential.data) {
    return <ErrorState message={credential.error ?? 'Gagal Memuat Kredensial'} />
  }

  if (reminder.error || !reminder.data) {
    return <ErrorState message={reminder.error ?? 'Gagal Memuat Saluran Notifikasi'} />
  }

  const telegram = reminder.data.channels.find((channel) => channel.id === 'telegram')
  const windows = reminder.data.channels.find((channel) => channel.id === 'windows')

  return (
    <div className="flex flex-1 flex-col gap-3">
      <SettingsCredentialCard
        credential={credential.data}
        isClearing={isClearing}
        onClear={() => void clear()}
      />
      <SettingsTelegramCard
        enabled={telegram?.enabled ?? false}
        isClearing={isClearingTelegram}
        isSaving={isSaving}
        isTesting={pendingId === 'telegram'}
        isToggling={isToggling}
        onClear={clearTelegram}
        onSave={save}
        onTest={() => void send('telegram')}
        onToggle={(enabled) => void toggle('telegram', enabled)}
        telegram={settings.data}
      />
      <SettingsWindowsCard
        available={windows?.configured ?? false}
        enabled={windows?.enabled ?? false}
        isTesting={pendingId === 'windows'}
        isToggling={isToggling}
        onTest={() => void send('windows')}
        onToggle={(enabled) => void toggle('windows', enabled)}
      />
    </div>
  )
}
