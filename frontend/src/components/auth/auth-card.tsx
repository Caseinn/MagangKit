import { HardDriveIcon, KeyIcon, ShieldCheckIcon } from '@phosphor-icons/react'

import { BrandMark } from '@/components/shared/brand-mark'

interface AuthCardProps {
  className?: string
}

const guarantees = [
  {
    body: 'Tersimpan Lokal Di Perangkat Ini, Bukan Di Server Aplikasi.',
    icon: KeyIcon,
    title: 'Password Tersimpan Lokal',
  },
  {
    body: 'Kredensial Hanya Dikirim Ke Kemnaker Saat Masuk Dan Saat Absen Otomatis.',
    icon: ShieldCheckIcon,
    title: 'Tidak Disebar Ke Server Lain',
  },
  {
    body: 'Sesi Berakhir Saat Aplikasi Ditutup, Jadi Anda Masuk Lagi Setiap Membuka.',
    icon: HardDriveIcon,
    title: 'Sesi Tidak Disimpan',
  },
]

/** Context column that explains where the credential ends up. */
export function AuthCard({ className }: AuthCardProps) {
  return (
    <div className={className}>
      <BrandMark inverted />

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-semibold text-primary-foreground xl:text-4xl">
            Masuk Dengan Akun Siapkerja
          </h1>
          <p className="text-primary-foreground/75">
            Pakai Akun MagangHub Yang Sama Dengan Portal Kemnaker.
          </p>
        </div>

        <ul className="flex flex-col gap-3 rounded-xl bg-primary-foreground/10 p-5">
          {guarantees.map((item) => (
            <li className="flex gap-3" key={item.title}>
              <item.icon className="mt-0.5 size-4 shrink-0 text-primary-foreground/80" />
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-primary-foreground">{item.title}</span>
                <span className="text-xs leading-relaxed text-primary-foreground/70">
                  {item.body}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
