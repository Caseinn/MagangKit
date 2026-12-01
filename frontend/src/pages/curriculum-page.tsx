import { BookOpenIcon } from '@phosphor-icons/react'

import { CurriculumPeriodTabs } from '@/components/curriculum/curriculum-period-tabs'
import { CurriculumSkeleton } from '@/components/curriculum/curriculum-skeleton'
import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { Card } from '@/components/ui/card'
import { useCurriculumPage } from '@/hooks/use-curriculum-page'

export function CurriculumPage() {
  const { defaultPeriodStart, error, isLoading, periods } = useCurriculumPage()

  if (isLoading) {
    return <CurriculumSkeleton />
  }

  if (error) {
    return <ErrorState message={error} />
  }

  if (periods.length === 0) {
    return (
      <EmptyState
        description="Kurikulum Muncul Setelah Penempatan Magang Aktif"
        icon={BookOpenIcon}
        title="Belum Ada Kurikulum"
      />
    )
  }

  return (
    <Card className="flex flex-1 flex-col gap-0 py-0">
      <CurriculumPeriodTabs defaultPeriodStart={defaultPeriodStart} periods={periods} />
    </Card>
  )
}
