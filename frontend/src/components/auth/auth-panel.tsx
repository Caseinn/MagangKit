import { HardDriveIcon, KeyIcon, ShieldCheckIcon } from '@phosphor-icons/react'

import { BrandMark } from '@/components/shared/brand-mark'

interface AuthPanelProps {
  className?: string
}

const guarantees = [
  {
    body: 'Email dan password disimpan di keyring sistem operasi, bukan di basis data aplikasi.',
    icon: KeyIcon,
    title: 'Kredensial di perangkat Anda',
  },
  {
    body: 'Kredensial hanya dikirim ke SSO Kemnaker saat absen dijalankan.',
    icon: ShieldCheckIcon,
    title: 'Tidak disebar ke server lain',
  },
  {
    body: 'Sesi absen berjalan lokal, jadi perangkat ini tetap memegang kendali penuh.',
    icon: HardDriveIcon,
    title: 'Absen tanpa cloud',
  },
]

/** Context column that explains where the credential ends up. */
export function AuthPanel({ className }: AuthPanelProps) {
  return (
    <div className={className}>
      <BrandMark inverted />

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-semibold text-primary-foreground xl:text-4xl">
            Masuk dengan akun Siapkerja
          </h1>
          <p className="text-primary-foreground/75">
            Gunakan akun MagangHub yang sama dengan portal Kemnaker, jadi absen otomatis tetap
            tercatat atas nama Anda.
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
