import { ExamIcon } from '@phosphor-icons/react'

import { EvaluationPeriodTabs } from '@/components/evaluation/evaluation-period-tabs'
import { EvaluationSkeleton } from '@/components/evaluation/evaluation-skeleton'
import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { Card } from '@/components/ui/card'
import { useEvaluation } from '@/hooks/use-evaluation'

export function EvaluationPage() {
  const { data, error, isLoading } = useEvaluation()

  if (isLoading) {
    return <EvaluationSkeleton />
  }

  if (error) {
    return <ErrorState message={error} />
  }

  const reports = data ?? []

  if (reports.length === 0) {
    return (
      <EmptyState
        description="Evaluasi Muncul Setelah Mentor Mengisi Penilaian Bulanan"
        icon={ExamIcon}
        title="Belum Ada Evaluasi"
      />
    )
  }

  return (
    <Card className="flex flex-1 flex-col gap-0 py-0">
      <EvaluationPeriodTabs reports={reports} />
    </Card>
  )
}
