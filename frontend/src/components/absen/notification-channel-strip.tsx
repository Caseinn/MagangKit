import { TelegramLogoIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'

interface NotificationChannelStripProps {
  telegramConfigured: boolean
}

/**
 * States where this automation reports, so the shared Telegram channel behind
 * Absen and Pengingat is never a surprise.
 */
export function NotificationChannelStrip({ telegramConfigured }: NotificationChannelStripProps) {
  return (
    <Card className="flex-row flex-wrap items-center gap-3 px-4 py-2.5">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-sky-50 text-sky-600">
        <TelegramLogoIcon className="size-4" weight="bold" />
      </div>
      <p className="min-w-0 flex-1 text-sm">
        <span className="font-medium max-sm:block">Notifikasi lewat Telegram</span>
        <span className="mx-1.5 text-muted-foreground max-sm:hidden">{'\u2014'}</span>
        <span className="text-muted-foreground max-sm:block">
          {telegramConfigured
            ? 'Hasil absen dan pengingat dikirim ke bot yang sama.'
            : 'Belum dihubungkan. Hasil absen dan pengingat tidak akan terkirim.'}
        </span>
      </p>
      <div className="flex shrink-0 items-center gap-2 max-sm:w-full max-sm:pl-10 sm:gap-3">
        {telegramConfigured ? (
          <Badge className="border-transparent bg-emerald-100 text-emerald-600">Tersambung</Badge>
        ) : (
          <Badge className="border-transparent bg-amber-100 text-amber-600">Belum Tersambung</Badge>
        )}
        <Link className="text-xs font-medium text-primary hover:underline" to="/pengaturan">
          {telegramConfigured ? 'Ubah' : 'Hubungkan'}
        </Link>
      </div>
    </Card>
  )
}
