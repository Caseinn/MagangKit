import { HistoryPanel } from '@/components/history/history-panel'
import { HistorySkeleton } from '@/components/history/history-skeleton'
import { ErrorState } from '@/components/shared/error-state'
import { useCalendar } from '@/hooks/use-calendar'
import { useHistoryPanel } from '@/hooks/use-history-panel'

export function HistoryPage() {
  const { data, error, isLoading, reload } = useCalendar()
  const view = useHistoryPanel({ data, onSubmitted: reload })

  if (isLoading) {
    return <HistorySkeleton />
  }

  if (error || !data) {
    return <ErrorState message={error ?? 'Gagal Memuat Riwayat'} />
  }

  return <HistoryPanel {...view} />
}
