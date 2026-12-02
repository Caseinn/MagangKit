import { BrandMark } from '@/components/shared/brand-mark'
import { cn } from '@/lib/utils'

interface PreloaderProps {
  className?: string
  isExiting: boolean
  progress: number
}

/**
 * Full-screen transition shown after login while the session data warms up.
 *
 * A single brand mark and a progress bar fill as the session data loads, then
 * the overlay fades out, so there is no status copy to read.
 */
export function Preloader({ className, isExiting, progress }: PreloaderProps) {
  const percent = Math.round(Math.min(progress, 1) * 100)

  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className={cn(
        'fixed inset-0 z-[100] flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-6 transition-opacity duration-300 motion-reduce:transition-none',
        isExiting ? 'pointer-events-none opacity-0' : 'opacity-100',
        className,
      )}
      role="status"
    >
      <BrandMark />

      <div className="flex w-full max-w-[13rem] flex-col gap-2">
        <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </div>
        <span className="self-end font-mono text-xs text-muted-foreground tabular-nums">
          {percent}%
        </span>
      </div>
    </div>
  )
}
