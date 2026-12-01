import {
  BellSimpleRingingIcon,
  PaperPlaneTiltIcon,
  TelegramLogoIcon,
  WindowsLogoIcon,
} from '@phosphor-icons/react'

import type { ReminderChannel, ReminderChannelId } from '@/types/reminder'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface ReminderChannelsCardProps {
  channels: ReminderChannel[]
  onSendTest: (channelId: ReminderChannelId) => void
  pendingId: null | ReminderChannelId
}

const channelIcons = {
  telegram: TelegramLogoIcon,
  windows: WindowsLogoIcon,
}

export function ReminderChannelsCard({
  channels,
  onSendTest,
  pendingId,
}: ReminderChannelsCardProps) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex items-center px-4 py-2.5">
        <CardTitle className="text-sm font-semibold">Saluran Notifikasi</CardTitle>
      </CardHeader>

      <ul className="flex flex-col divide-y border-t">
        {channels.map((channel) => {
          const Icon = channelIcons[channel.id]
          const sending = pendingId === channel.id
          return (
            <li className="flex items-center gap-3 px-4 py-2.5" key={channel.id}>
              <div
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-lg',
                  channel.configured ? 'bg-sky-50 text-sky-600' : 'bg-muted text-muted-foreground',
                )}
              >
                <Icon className="size-4.5" weight="bold" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{channel.label}</span>
                  <Badge
                    className={cn(
                      'border-transparent',
                      channel.configured
                        ? 'bg-emerald-100 text-emerald-600'
                        : 'bg-amber-100 text-amber-600',
                    )}
                  >
                    {channel.configured ? 'Aktif' : 'Belum Aktif'}
                  </Badge>
                </div>
                <span className="truncate text-xs text-muted-foreground">{channel.detail}</span>
              </div>
              {channel.testable && (
                <Button
                  disabled={pendingId !== null}
                  onClick={() => onSendTest(channel.id)}
                  size="xs"
                  variant="outline"
                >
                  {sending ? (
                    <BellSimpleRingingIcon className="animate-pulse" weight="bold" />
                  ) : (
                    <PaperPlaneTiltIcon weight="bold" />
                  )}
                  {sending ? 'Mengirim\u2026' : 'Tes'}
                </Button>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
