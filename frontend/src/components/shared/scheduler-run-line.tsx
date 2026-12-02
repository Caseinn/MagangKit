import { formatDateTime } from '@/lib/format'
import { schedulerResultStatus } from '@/lib/scheduler'
import { cn } from '@/lib/utils'

interface SchedulerRunLineProps {
  lastRunAt: null | string
  result: null | number
}

/** Shows when Windows last ran a task and how it ended. */
export function SchedulerRunLine({ lastRunAt, result }: SchedulerRunLineProps) {
  if (!lastRunAt) {
    return <span className="text-muted-foreground">Sistem belum pernah menjalankan</span>
  }
  const status = schedulerResultStatus(result)
  return (
    <span>
      Sistem{' '}
      <span className="font-medium text-foreground tabular-nums">{formatDateTime(lastRunAt)}</span>{' '}
      <span className={cn(status.ok ? 'text-emerald-600' : 'text-red-600')}>{status.label}</span>
    </span>
  )
}
