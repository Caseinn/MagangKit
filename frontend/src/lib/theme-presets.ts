export type ThemePreset = 'caffeine' | 'corporate'

export const DEFAULT_THEME_PRESET: ThemePreset = 'corporate'

/** Narrows an arbitrary stored string to a supported preset. */
export function toThemePreset(value: null | string): ThemePreset {
  return value === 'caffeine' ? 'caffeine' : DEFAULT_THEME_PRESET
}
