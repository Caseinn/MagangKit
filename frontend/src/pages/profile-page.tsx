import { ProfileDetails } from '@/components/profile/profile-details'
import { ProfileHero } from '@/components/profile/profile-hero'
import { ProfileSkeleton } from '@/components/profile/profile-skeleton'
import { ErrorState } from '@/components/shared/error-state'
import { useProfilePage } from '@/hooks/use-profile-page'

export function ProfilePage() {
  const { bank, error, isLoading, point, profile } = useProfilePage()

  if (isLoading) {
    return <ProfileSkeleton />
  }

  if (error) {
    return <ErrorState message={error} />
  }

  return (
    <div className="flex flex-col gap-4">
      <ProfileHero profile={profile} />
      <ProfileDetails bank={bank} point={point} profile={profile} />
    </div>
  )
}
