import { SettingsSkeleton } from '@/components/settings/settings-skeleton'
import { SettingsTelegramCard } from '@/components/settings/settings-telegram-card'
import { ErrorState } from '@/components/shared/error-state'
import { useSettings } from '@/hooks/use-settings'
import { useUpdateTelegram } from '@/hooks/use-update-telegram'

export function SettingsPage() {
  const { data, error, isLoading, replace } = useSettings()
  const { clear, isClearing, isSaving, save } = useUpdateTelegram(replace)

  if (isLoading) {
    return <SettingsSkeleton />
  }

  if (error || !data) {
    return <ErrorState message={error ?? 'Gagal Memuat Pengaturan'} />
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      <SettingsTelegramCard
        isClearing={isClearing}
        isSaving={isSaving}
        onClear={clear}
        onSave={save}
        telegram={data}
      />
    </div>
  )
}
