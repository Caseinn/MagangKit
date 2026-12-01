import { PaletteIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { useThemeSwitcher } from '@/hooks/use-theme-switcher'

export function ThemeSwitcher() {
  const { buttonRef, toggle } = useThemeSwitcher()

  return (
    <Button
      aria-label="Ganti tema"
      data-theme-trigger
      onClick={toggle}
      ref={buttonRef}
      size="icon-sm"
      variant="ghost"
    >
      <PaletteIcon weight="bold" />
    </Button>
  )
}
