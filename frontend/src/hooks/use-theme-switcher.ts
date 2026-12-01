import { type RefObject, useRef } from 'react'

import { useThemePreset } from '@/hooks/use-theme-preset'

interface ThemeSwitcher {
  buttonRef: RefObject<HTMLButtonElement | null>
  toggle: () => void
}

/** Toggles the theme preset and reveals the change from the trigger's centre. */
export function useThemeSwitcher(): ThemeSwitcher {
  const { preset, setPreset } = useThemePreset()
  const buttonRef = useRef<HTMLButtonElement>(null)

  const toggle = () => {
    const next = preset === 'corporate' ? 'caffeine' : 'corporate'
    const button = buttonRef.current ?? document.querySelector<HTMLElement>('[data-theme-trigger]')
    const rect = button?.getBoundingClientRect()
    setPreset(
      next,
      rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : undefined,
    )
  }

  return { buttonRef, toggle }
}
