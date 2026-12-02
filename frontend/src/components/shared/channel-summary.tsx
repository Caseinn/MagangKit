import { ChatCircleTextIcon, TelegramLogoIcon, WindowsLogoIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'

import type { ReminderChannel } from '@/types/reminder'

import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface ChannelSummaryProps {
  channels: ReminderChannel[]
}

const channelIcons = {
  ntfy: ChatCircleTextIcon,
  telegram: TelegramLogoIcon,
  windows: WindowsLogoIcon,
}

/** States where notifications are delivered, with a link to the page that changes it. */
export function ChannelSummary({ channels }: ChannelSummaryProps) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex items-center justify-between px-4 py-2.5">
        <CardTitle className="text-sm font-semibold">Saluran Notifikasi</CardTitle>
        <Link className="text-xs font-medium text-primary hover:underline" to="/pengaturan">
          Ubah
        </Link>
      </CardHeader>

      <ul className="flex flex-col divide-y border-t">
        {channels.map((channel) => {
          const Icon = channelIcons[channel.id]
          return (
            <li className="flex items-center gap-3 px-4 py-2.5" key={channel.id}>
              <div
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-lg',
                  channel.configured && channel.enabled
                    ? 'bg-sky-50 text-sky-600'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                <Icon className="size-4.5" weight="bold" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{channel.label}</span>
                  <Badge className={cn('border-transparent', channelTone(channel))}>
                    {channelLabel(channel)}
                  </Badge>
                </div>
                <span className="truncate text-xs text-muted-foreground">{channel.detail}</span>
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

/** Placeholder that keeps the channel card's shape while it loads. */
export function ChannelSummarySkeleton() {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex items-center justify-between px-4 py-2.5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-2.5 w-10" />
      </CardHeader>

      <div className="flex flex-col divide-y border-t">
        {Array.from({ length: 3 }).map((_, index) => (
          <div className="flex items-center gap-3 px-4 py-2.5" key={index}>
            <Skeleton className="size-8 shrink-0 rounded-lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-3 w-52 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

function channelLabel(channel: ReminderChannel): string {
  if (!channel.configured) {
    return 'Belum Aktif'
  }
  return channel.enabled ? 'Aktif' : 'Nonaktif'
}

function channelTone(channel: ReminderChannel): string {
  if (!channel.configured) {
    return 'bg-amber-100 text-amber-600'
  }
  return channel.enabled ? 'bg-emerald-100 text-emerald-600' : 'bg-muted text-muted-foreground'
}
