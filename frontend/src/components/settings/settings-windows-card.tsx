import { BellSimpleRingingIcon, PaperPlaneTiltIcon, WindowsLogoIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'

interface SettingsWindowsCardProps {
  available: boolean
  enabled: boolean
  isTesting: boolean
  isToggling: boolean
  onTest: () => void
  onToggle: (enabled: boolean) => void
}

export function SettingsWindowsCard({
  available,
  enabled,
  isTesting,
  isToggling,
  onTest,
  onToggle,
}: SettingsWindowsCardProps) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-2">
          <WindowsLogoIcon className="size-4 text-sky-500" weight="bold" />
          <CardTitle className="text-sm font-semibold">Notifikasi Windows</CardTitle>
          <Badge
            className={
              available
                ? 'border-transparent bg-emerald-100 text-emerald-600'
                : 'border-transparent bg-amber-100 text-amber-600'
            }
          >
            {available ? 'Tersedia' : 'Tidak Tersedia'}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{enabled ? 'Aktif' : 'Nonaktif'}</span>
          <Switch
            aria-label="Aktifkan pengingat lewat Notifikasi Windows"
            checked={enabled}
            disabled={!available || isToggling}
            onCheckedChange={onToggle}
          />
        </div>
      </CardHeader>

      <CardContent className="flex items-center justify-between gap-3 border-t px-4 py-3">
        <p className="text-xs text-muted-foreground">
          {available
            ? 'Pengingat tampil sebagai notifikasi Windows saat Anda login ke perangkat ini.'
            : 'Notifikasi Windows tidak tersedia di perangkat ini.'}
        </p>
        <Button disabled={!available || isTesting} onClick={onTest} size="xs" variant="outline">
          {isTesting ? (
            <BellSimpleRingingIcon className="animate-pulse" weight="bold" />
          ) : (
            <PaperPlaneTiltIcon weight="bold" />
          )}
          {isTesting ? 'Mengirim\u2026' : 'Tes'}
        </Button>
      </CardContent>
    </Card>
  )
}
