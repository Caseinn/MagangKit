import type { NavigationView } from '@/types/navigation'

export interface NavigationGroup {
  items: NavigationItem[]
  label?: string
}

export interface NavigationItem {
  label: string
  path: string
  view: NavigationView
}

const profileItem: NavigationItem = {
  label: 'Profil MagangHub',
  path: '/profil',
  view: 'profile',
}

const settingsItem: NavigationItem = {
  label: 'Pengaturan',
  path: '/pengaturan',
  view: 'settings',
}

export const navigationGroups: NavigationGroup[] = [
  {
    items: [
      { label: 'Ringkasan', path: '/', view: 'dashboard' },
      { label: 'Riwayat', path: '/riwayat', view: 'history' },
    ],
  },
  {
    items: [
      { label: 'Kurikulum', path: '/kurikulum', view: 'curriculum' },
      { label: 'Evaluasi', path: '/evaluasi', view: 'evaluation' },
      { label: 'Uang Saku', path: '/uang-saku', view: 'stipend' },
    ],
    label: 'Perkembangan',
  },
  {
    items: [
      { label: 'Absen', path: '/absen-otomatis', view: 'auto-attendance' },
      { label: 'Pengingat', path: '/pengingat-otomatis', view: 'auto-reminder' },
    ],
    label: 'Automasi',
  },
]

const navigationItems = [
  ...navigationGroups.flatMap((group) => group.items),
  profileItem,
  settingsItem,
]

/** Returns the group label that owns a view, if it sits inside a labelled group. */
export function findGroupLabel(view: NavigationView): string | undefined {
  return navigationGroups.find((group) => group.items.some((item) => item.view === view))?.label
}

export function findNavigationItem(view: NavigationView): NavigationItem {
  const item = navigationItems.find((candidate) => candidate.view === view)
  if (!item) {
    throw new Error(`Unknown view: ${view}`)
  }
  return item
}

/** Resolves a URL pathname to its navigation view, defaulting to the dashboard. */
export function findViewByPath(pathname: string): NavigationView {
  const normalised = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return navigationItems.find((item) => item.path === normalised)?.view ?? 'dashboard'
}
