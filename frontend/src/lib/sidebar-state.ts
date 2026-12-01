const SIDEBAR_COOKIE_NAME = 'sidebar_state'

/** Reads the persisted sidebar state written by the sidebar provider. */
export function readSidebarOpen(): boolean {
  const match = document.cookie.match(new RegExp(`(?:^|; )${SIDEBAR_COOKIE_NAME}=([^;]*)`))
  return match?.[1] !== 'false'
}
