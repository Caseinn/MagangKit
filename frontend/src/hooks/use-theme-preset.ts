import { useCallback, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import { type ThemePreset, toThemePreset } from '@/lib/theme-presets'

const STORAGE_KEY = 'auto-absen-theme-preset'
const TRANSITION_CLASS = 'theme-switching'
const FALLBACK_DURATION = 600
const REVEAL_DURATION = 800

export interface ThemeOrigin {
  x: number
  y: number
}

/** Switches the active theme preset, persists it, and reveals the change. */
export function useThemePreset() {
  const [preset, setPresetState] = useState<ThemePreset>(() =>
    toThemePreset(localStorage.getItem(STORAGE_KEY)),
  )
  const presetRef = useRef<ThemePreset>(preset)
  const isTransitioningRef = useRef(false)
  const activeAnimRef = useRef<Animation | null>(null)

  const setPreset = useCallback((next: ThemePreset, origin?: ThemeOrigin) => {
    if (next === presetRef.current || isTransitioningRef.current) return

    presetRef.current = next
    localStorage.setItem(STORAGE_KEY, next)

    const apply = () => {
      applyPreset(next)
      setPresetState(next)
    }

    if (typeof document.startViewTransition !== 'function' || !origin) {
      const root = document.documentElement
      root.classList.add(TRANSITION_CLASS)
      void root.offsetWidth
      apply()
      window.setTimeout(() => root.classList.remove(TRANSITION_CLASS), FALLBACK_DURATION)
      return
    }

    const [clipFrom, clipTo] = circleClipPaths(origin, window.innerWidth, window.innerHeight)
    const root = document.documentElement
    root.style.setProperty('--theme-vt-clip-from', clipFrom)

    const cleanup = () => {
      isTransitioningRef.current = false
      root.style.removeProperty('--theme-vt-clip-from')
      activeAnimRef.current?.cancel()
      activeAnimRef.current = null
    }

    isTransitioningRef.current = true
    const transition = document.startViewTransition(() => {
      flushSync(apply)
    })

    transition.finished.finally(cleanup).catch(() => undefined)

    transition.ready
      .then(() => {
        activeAnimRef.current = document.documentElement.animate(
          { clipPath: [clipFrom, clipTo] },
          {
            duration: REVEAL_DURATION,
            easing: 'ease-in-out',
            fill: 'forwards',
            pseudoElement: '::view-transition-new(root)',
          },
        )
      })
      .catch(() => undefined)
  }, [])

  return { preset, setPreset }
}

function applyPreset(preset: ThemePreset): void {
  document.documentElement.dataset.themePreset = preset
}

function circleClipPaths(
  origin: ThemeOrigin,
  viewportWidth: number,
  viewportHeight: number,
): [string, string] {
  const toX = (x: number) => `${(x / viewportWidth) * 100}%`
  const toY = (y: number) => `${(y / viewportHeight) * 100}%`
  const maxRadius = Math.hypot(
    Math.max(origin.x, viewportWidth - origin.x),
    Math.max(origin.y, viewportHeight - origin.y),
  )
  const radiusPercent = (maxRadius / (Math.hypot(viewportWidth, viewportHeight) / Math.SQRT2)) * 100
  return [
    `circle(0% at ${toX(origin.x)} ${toY(origin.y)})`,
    `circle(${radiusPercent}% at ${toX(origin.x)} ${toY(origin.y)})`,
  ]
}
