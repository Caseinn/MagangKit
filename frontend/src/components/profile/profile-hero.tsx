import { AtIcon, BriefcaseIcon, CalendarDotsIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'

import type { MagangHubProfile } from '@/types/profile'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { initialsOf } from '@/lib/format'
import { internshipProgress } from '@/lib/profile'

interface ProfileHeroProps {
  profile: MagangHubProfile
}

export function ProfileHero({ profile }: ProfileHeroProps) {
  const progress = internshipProgress(profile.start_date, profile.end_date)

  return (
    <section className="rounded-xl border bg-card p-5 text-card-foreground shadow-sm">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar className="size-16 shrink-0 rounded-xl bg-muted ring-1 ring-border">
          {profile.photo_url ? (
            <AvatarImage
              alt={profile.name}
              className="rounded-[inherit] object-cover object-top"
              src={profile.photo_url}
            />
          ) : null}
          <AvatarFallback className="rounded-xl text-lg">{initialsOf(profile.name)}</AvatarFallback>
        </Avatar>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">{profile.name}</h1>
            <Badge variant={profile.active ? 'default' : 'secondary'}>
              {profile.active ? 'Aktif' : 'Tidak Aktif'}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <BriefcaseIcon className="size-4" />
              {profile.job_role || 'Peran belum diisi'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <AtIcon className="size-4" />
              {profile.email || 'Email belum diisi'}
            </span>
          </div>
        </div>

        <Button asChild className="shrink-0 max-sm:w-full" size="sm" variant="outline">
          <Link to="/pengaturan">Pengaturan</Link>
        </Button>
      </div>

      {progress && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <CalendarDotsIcon className="size-4 shrink-0 text-muted-foreground" />
          <div className="h-2 min-w-24 flex-1 overflow-hidden rounded-full bg-primary/15">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <span className="shrink-0 text-sm font-medium tabular-nums">
            {progress.percent}%
            <span className="ml-1 font-normal text-muted-foreground">
              · {progress.elapsedDays}/{progress.totalDays} hari
            </span>
          </span>
        </div>
      )}
    </section>
  )
}
