import { useEffect, useRef, useState } from 'react'

import { prefetchSessionData } from '@/lib/prefetch'

const MIN_VISIBLE_MS = 1600
const MAX_VISIBLE_MS = 5000
const EXIT_MS = 320
const TICK_MS = 80

const MILESTONES = [0.34, 0.68, 0.92]

interface PreloaderState {
  isExiting: boolean
  progress: number
}

/**
 * Drives the post-login preloader from real prefetch readiness.
 *
 * Progress creeps toward the milestone owned by each settled prefetch, then
 * fills to completion once both settle or the cap is reached, so the bar always
 * reaches full before the overlay leaves. A minimum dwell keeps a warm cache
 * from flashing the overlay away; the cap keeps a slow network from stalling.
 */
export function usePreloader(onDone: () => void): PreloaderState {
  const [progress, setProgress] = useState(0.06)
  const [isExiting, setIsExiting] = useState(false)
  const onDoneRef = useRef(onDone)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    let cancelled = false
    let exiting = false
    let current = 0.06
    let settled = 0
    let ready = false
    const timers: number[] = []
    const startedAt = Date.now()

    const finish = () => {
      if (exiting || cancelled) {
        return
      }
      exiting = true
      setIsExiting(true)
      timers.push(
        window.setTimeout(() => {
          if (!cancelled) {
            onDoneRef.current()
          }
        }, EXIT_MS),
      )
    }

    const tick = () => {
      if (cancelled || exiting) {
        return
      }
      if (Date.now() - startedAt >= MAX_VISIBLE_MS) {
        ready = true
      }
      const ceiling = ready ? 1 : (MILESTONES[settled] ?? 1)
      const step = Math.max((ceiling - current) * 0.16, 0.004)
      current = Math.min(current + step, ceiling)
      setProgress(current)

      const dwelled = Date.now() - startedAt >= MIN_VISIBLE_MS
      if (ready && dwelled && current >= 0.995) {
        setProgress(1)
        finish()
        return
      }
      timers.push(window.setTimeout(tick, TICK_MS))
    }

    timers.push(window.setTimeout(tick, TICK_MS))

    const loads = prefetchSessionData()
    const markSettled = () => {
      settled += 1
      if (settled >= loads.length) {
        ready = true
      }
    }
    for (const load of loads) {
      load.then(markSettled, markSettled)
    }

    return () => {
      cancelled = true
      for (const timer of timers) {
        window.clearTimeout(timer)
      }
    }
  }, [])

  return { isExiting, progress }
}
