import { HistoryCard } from '@/components/history/history-card'
import { HistorySkeleton } from '@/components/history/history-skeleton'
import { ErrorState } from '@/components/shared/error-state'
import { useCalendar } from '@/hooks/use-calendar'
import { useHistoryCard } from '@/hooks/use-history-card'

export function HistoryPage() {
  const { data, error, isLoading, reload } = useCalendar()
  const view = useHistoryCard({ data, onSubmitted: reload })

  if (isLoading) {
    return <HistorySkeleton />
  }

  if (error || !data) {
    return <ErrorState message={error ?? 'Gagal Memuat Riwayat'} />
  }

  return <HistoryCard {...view} />
}
