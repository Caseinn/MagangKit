import {
  BellSimpleRingingIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeSlashIcon,
  PaperPlaneTiltIcon,
  TelegramLogoIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import type { TelegramConfig, TelegramInput } from '@/types/settings'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useTelegramForm } from '@/hooks/use-telegram-form'

interface SettingsTelegramCardProps {
  enabled: boolean
  isClearing: boolean
  isSaving: boolean
  isTesting: boolean
  isToggling: boolean
  onClear: () => void
  onSave: (input: TelegramInput) => Promise<unknown>
  onTest: () => void
  onToggle: (enabled: boolean) => void
  telegram: TelegramConfig
}

export function SettingsTelegramCard({
  enabled,
  isClearing,
  isSaving,
  isTesting,
  isToggling,
  onClear,
  onSave,
  onTest,
  onToggle,
  telegram,
}: SettingsTelegramCardProps) {
  const {
    canSave,
    chatId,
    errors,
    save,
    toggleVisible,
    token,
    updateChatId,
    updateToken,
    visible,
  } = useTelegramForm({ onSave, telegram })

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-2">
          <TelegramLogoIcon className="size-4 text-sky-500" weight="bold" />
          <CardTitle className="text-sm font-semibold">Bot Telegram</CardTitle>
          <Badge
            className={
              telegram.configured
                ? 'border-transparent bg-emerald-100 text-emerald-600'
                : 'border-transparent bg-amber-100 text-amber-600'
            }
          >
            {telegram.configured ? 'Tersambung' : 'Belum Tersambung'}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{enabled ? 'Aktif' : 'Nonaktif'}</span>
          <Switch
            aria-label="Aktifkan pengingat lewat Telegram"
            checked={enabled}
            disabled={!telegram.configured || isToggling}
            onCheckedChange={onToggle}
          />
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 border-t px-4 py-3">
        <p className="text-xs text-muted-foreground">
          Pengingat dan hasil absen otomatis dikirim lewat bot ini. Buat bot di @BotFather, lalu isi
          Token bot dan Chat ID Anda.
        </p>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="telegram-token">Token Bot</Label>
          <div className="relative">
            <Input
              aria-invalid={Boolean(errors.token)}
              autoComplete="off"
              className="pr-10 font-mono text-xs"
              id="telegram-token"
              onChange={(event) => updateToken(event.target.value)}
              placeholder={
                telegram.configured ? `Tersimpan: ${telegram.token_hint}` : '123456:ABC-DEF'
              }
              spellCheck={false}
              type={visible ? 'text' : 'password'}
              value={token}
            />
            <Button
              aria-label={visible ? 'Sembunyikan token' : 'Tampilkan token'}
              className="absolute inset-y-0 right-0 rounded-l-none text-muted-foreground hover:bg-transparent"
              onClick={toggleVisible}
              size="icon"
              type="button"
              variant="ghost"
            >
              {visible ? <EyeSlashIcon className="size-4" /> : <EyeIcon className="size-4" />}
            </Button>
          </div>
          {errors.token ? <p className="text-xs text-destructive">{errors.token}</p> : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="telegram-chat-id">Chat ID</Label>
          <Input
            aria-invalid={Boolean(errors.chat_id)}
            autoComplete="off"
            className="font-mono text-xs"
            id="telegram-chat-id"
            inputMode="numeric"
            onChange={(event) => updateChatId(event.target.value)}
            placeholder="845123456"
            spellCheck={false}
            value={chatId}
          />
          {errors.chat_id ? <p className="text-xs text-destructive">{errors.chat_id}</p> : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t pt-3">
          {telegram.configured && (
            <Button
              disabled={isClearing || isSaving || isTesting}
              onClick={onTest}
              size="xs"
              variant="outline"
            >
              {isTesting ? (
                <BellSimpleRingingIcon className="animate-pulse" weight="bold" />
              ) : (
                <PaperPlaneTiltIcon weight="bold" />
              )}
              {isTesting ? 'Mengirim\u2026' : 'Tes'}
            </Button>
          )}
          {telegram.configured && (
            <Button disabled={isClearing || isSaving} onClick={onClear} size="xs" variant="ghost">
              <TrashIcon weight="bold" />
              {isClearing ? 'Menghapus\u2026' : 'Hapus'}
            </Button>
          )}
          <Button disabled={!canSave || isSaving} onClick={save} size="xs">
            <CheckCircleIcon weight="bold" />
            {isSaving ? 'Menyimpan\u2026' : 'Simpan'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
