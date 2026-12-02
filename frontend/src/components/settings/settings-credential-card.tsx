import { KeyIcon, TrashIcon } from '@phosphor-icons/react'

import type { CredentialStatus } from '@/types/auth'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface SettingsCredentialCardProps {
  credential: CredentialStatus
  isClearing: boolean
  onClear: () => void
}

export function SettingsCredentialCard({
  credential,
  isClearing,
  onClear,
}: SettingsCredentialCardProps) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-2">
          <KeyIcon className="size-4 text-amber-500" weight="bold" />
          <CardTitle className="text-sm font-semibold">Kredensial Otomatis</CardTitle>
          <Badge
            className={
              credential.configured
                ? 'border-transparent bg-emerald-100 text-emerald-600'
                : 'border-transparent bg-amber-100 text-amber-600'
            }
          >
            {credential.configured ? 'Tersimpan' : 'Belum Tersimpan'}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 border-t px-4 py-3">
        <p className="text-xs text-muted-foreground">
          Kredensial Siapkerja ini dipakai absen dan pengingat otomatis saat aplikasi tidak terbuka.
          Kredensial terpisah dari sesi login Anda.
        </p>

        {credential.configured ? (
          <div className="rounded-md border bg-muted/40 px-3 py-2">
            <span className="truncate font-mono text-xs">{credential.username}</span>
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2 border-t pt-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button disabled={!credential.configured || isClearing} size="xs" variant="ghost">
                <TrashIcon weight="bold" />
                {isClearing ? 'Menghapus\u2026' : 'Hapus'}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Hapus Kredensial Otomatis?</AlertDialogTitle>
                <AlertDialogDescription>
                  Kredensial {credential.username} akan dihapus dari perangkat ini. Absen dan
                  pengingat otomatis akan berhenti sampai Anda masuk lagi.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Batal</AlertDialogCancel>
                <AlertDialogAction disabled={isClearing} onClick={onClear} variant="destructive">
                  Hapus
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  )
}
