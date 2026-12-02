import { SettingsCredentialCard } from '@/components/settings/settings-credential-card'
import { SettingsNtfyCard } from '@/components/settings/settings-ntfy-card'
import { SettingsSkeleton } from '@/components/settings/settings-skeleton'
import { SettingsTelegramCard } from '@/components/settings/settings-telegram-card'
import { SettingsWindowsCard } from '@/components/settings/settings-windows-card'
import { ErrorState } from '@/components/shared/error-state'
import { useChannelToggle } from '@/hooks/use-channel-toggle'
import { useClearCredential } from '@/hooks/use-clear-credential'
import { useCredential } from '@/hooks/use-credential'
import { useNtfy } from '@/hooks/use-ntfy'
import { useReminder } from '@/hooks/use-reminder'
import { useSettings } from '@/hooks/use-settings'
import { useTestReminder } from '@/hooks/use-test-reminder'
import { useUpdateNtfy } from '@/hooks/use-update-ntfy'
import { useUpdateTelegram } from '@/hooks/use-update-telegram'

export function SettingsPage() {
  const settings = useSettings()
  const ntfy = useNtfy()
  const credential = useCredential()
  const reminder = useReminder()
  const { pendingId, send } = useTestReminder()
  const { isToggling, toggle } = useChannelToggle(reminder.replace)
  const { clear, isClearing } = useClearCredential()
  const {
    clear: clearTelegram,
    isClearing: isClearingTelegram,
    isSaving,
    save,
  } = useUpdateTelegram(settings.replace)
  const {
    clear: clearNtfy,
    isClearing: isClearingNtfy,
    isSaving: isSavingNtfy,
    save: saveNtfy,
  } = useUpdateNtfy(ntfy.replace)

  if (settings.isLoading || ntfy.isLoading || credential.isLoading || reminder.isLoading) {
    return <SettingsSkeleton />
  }

  if (settings.error || !settings.data) {
    return <ErrorState message={settings.error ?? 'Gagal Memuat Pengaturan'} />
  }

  if (ntfy.error || !ntfy.data) {
    return <ErrorState message={ntfy.error ?? 'Gagal Memuat ntfy'} />
  }

  if (credential.error || !credential.data) {
    return <ErrorState message={credential.error ?? 'Gagal Memuat Kredensial'} />
  }

  if (reminder.error || !reminder.data) {
    return <ErrorState message={reminder.error ?? 'Gagal Memuat Saluran Notifikasi'} />
  }

  const telegramChannel = reminder.data.channels.find((channel) => channel.id === 'telegram')
  const ntfyChannel = reminder.data.channels.find((channel) => channel.id === 'ntfy')
  const windows = reminder.data.channels.find((channel) => channel.id === 'windows')

  return (
    <div className="flex flex-1 flex-col gap-3">
      <SettingsCredentialCard
        credential={credential.data}
        isClearing={isClearing}
        onClear={() => void clear()}
      />
      <SettingsTelegramCard
        enabled={telegramChannel?.enabled ?? false}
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
      <SettingsNtfyCard
        enabled={ntfyChannel?.enabled ?? false}
        isClearing={isClearingNtfy}
        isSaving={isSavingNtfy}
        isTesting={pendingId === 'ntfy'}
        isToggling={isToggling}
        ntfy={ntfy.data}
        onClear={clearNtfy}
        onSave={saveNtfy}
        onTest={() => void send('ntfy')}
        onToggle={(enabled) => void toggle('ntfy', enabled)}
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
