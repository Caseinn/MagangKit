import type { ReactNode } from 'react'

import {
  BankIcon,
  CalendarDotsIcon,
  CreditCardIcon,
  type Icon,
  MapTrifoldIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react'

import type { MapPoint } from '@/lib/map'
import type { MagangHubProfile } from '@/types/profile'
import type { BankAccount } from '@/types/stipend'

import { PlacementMap } from '@/components/profile/placement-map'
import { Card } from '@/components/ui/card'
import { formatDateLong, formatOffDays } from '@/lib/format'
import { cn } from '@/lib/utils'

interface Fact {
  label: string
  value: string
}

interface ProfileDetailsProps {
  bank: BankAccount | null
  point: MapPoint | null
  profile: MagangHubProfile
}

interface SectionProps {
  children: ReactNode
  icon: Icon
  title: string
}

export function ProfileDetails({ bank, point, profile }: ProfileDetailsProps) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <Section icon={CalendarDotsIcon} title="Periode Magang">
        <FactGrid
          facts={[
            {
              label: 'Mulai',
              value: profile.start_date ? formatDateLong(profile.start_date) : '—',
            },
            {
              label: 'Selesai',
              value: profile.end_date ? formatDateLong(profile.end_date) : '—',
            },
            { label: 'Hari Libur', value: formatOffDays(profile.off_days) },
            { label: 'Batch', value: profile.batch_name || '—' },
          ]}
        />
      </Section>

      <Section icon={MapTrifoldIcon} title="Penempatan">
        <FactGrid
          facts={[
            { label: 'Perusahaan', value: profile.company },
            { label: 'Lokasi', value: profile.location },
            { label: 'Provinsi', value: profile.province_name },
            { label: 'Alamat', value: profile.company_address },
          ]}
        />
      </Section>

      <Section icon={UsersThreeIcon} title="Pendampingan">
        <FactGrid
          facts={[
            { label: 'Mentor', value: profile.mentor_name },
            { label: 'Email', value: profile.mentor_email },
          ]}
        />
      </Section>

      {bank && (
        <Section icon={BankIcon} title="Rekening Uang Saku">
          <div className="flex items-center gap-3 rounded-lg border bg-muted/40 px-3 py-2.5">
            <CreditCardIcon className="size-5 shrink-0 text-muted-foreground" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-xs text-muted-foreground">{bank.bank_name || 'Bank'}</span>
              <span className="font-mono text-sm font-medium tabular-nums">
                {bank.account_number || '—'}
              </span>
            </div>
            <span className="max-w-[45%] truncate text-right text-xs text-muted-foreground">
              {bank.account_holder_name || '—'}
            </span>
          </div>
        </Section>
      )}

      {point && (
        <div className="overflow-hidden">
          <PlacementMap label={profile.company} point={point} />
        </div>
      )}
    </Card>
  )
}

function FactGrid({ facts }: { facts: Fact[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {facts.map((fact) => (
        <div className="flex min-w-0 flex-col gap-0.5" key={fact.label}>
          <dt className="text-xs text-muted-foreground">{fact.label}</dt>
          <dd className={cn('text-sm break-words', !fact.value && 'text-muted-foreground')}>
            {fact.value || '—'}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Section({ children, icon: Icon, title }: SectionProps) {
  return (
    <section className="flex flex-col gap-3 border-b px-4 py-4 last:border-b-0">
      <h2 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        <Icon className="size-3.5" />
        {title}
      </h2>
      {children}
    </section>
  )
}
