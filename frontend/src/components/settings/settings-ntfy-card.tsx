import {
  BellSimpleRingingIcon,
  ChatCircleTextIcon,
  CheckCircleIcon,
  PaperPlaneTiltIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import type { NtfyConfig, NtfyInput } from '@/types/settings'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useNtfyForm } from '@/hooks/use-ntfy-form'

interface SettingsNtfyCardProps {
  enabled: boolean
  isClearing: boolean
  isSaving: boolean
  isTesting: boolean
  isToggling: boolean
  ntfy: NtfyConfig
  onClear: () => void
  onSave: (input: NtfyInput) => Promise<unknown>
  onTest: () => void
  onToggle: (enabled: boolean) => void
}

export function SettingsNtfyCard({
  enabled,
  isClearing,
  isSaving,
  isTesting,
  isToggling,
  ntfy,
  onClear,
  onSave,
  onTest,
  onToggle,
}: SettingsNtfyCardProps) {
  const { canSave, errors, save, server, topic, updateServer, updateTopic } = useNtfyForm({
    ntfy,
    onSave,
  })

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-2">
          <ChatCircleTextIcon className="size-4 text-sky-500" weight="bold" />
          <CardTitle className="text-sm font-semibold">ntfy</CardTitle>
          <Badge
            className={
              ntfy.configured
                ? 'border-transparent bg-emerald-100 text-emerald-600'
                : 'border-transparent bg-amber-100 text-amber-600'
            }
          >
            {ntfy.configured ? 'Tersambung' : 'Belum Tersambung'}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{enabled ? 'Aktif' : 'Nonaktif'}</span>
          <Switch
            aria-label="Aktifkan pengingat lewat ntfy"
            checked={enabled}
            disabled={!ntfy.configured || isToggling}
            onCheckedChange={onToggle}
          />
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 border-t px-4 py-3">
        <p className="text-xs text-muted-foreground">
          Pengingat dan hasil absen dikirim ke HP lewat aplikasi ntfy. Pasang aplikasi ntfy, isi
          server dan topik yang sama, lalu aktifkan saluran ini.
        </p>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ntfy-server">Server</Label>
          <Input
            aria-invalid={Boolean(errors.server)}
            autoComplete="off"
            className="font-mono text-xs"
            id="ntfy-server"
            onChange={(event) => updateServer(event.target.value)}
            placeholder="https://ntfy.sh"
            spellCheck={false}
            value={server}
          />
          {errors.server ? <p className="text-xs text-destructive">{errors.server}</p> : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ntfy-topic">Topik</Label>
          <Input
            aria-invalid={Boolean(errors.topic)}
            autoComplete="off"
            className="font-mono text-xs"
            id="ntfy-topic"
            onChange={(event) => updateTopic(event.target.value)}
            placeholder="topik-notifikasi"
            spellCheck={false}
            value={topic}
          />
          {errors.topic ? <p className="text-xs text-destructive">{errors.topic}</p> : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t pt-3">
          {ntfy.configured && (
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
          {ntfy.configured && (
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
