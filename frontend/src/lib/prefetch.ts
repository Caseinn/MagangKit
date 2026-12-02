import { fetchDashboard, fetchProfile } from '@/lib/api-client'
import { prefetch } from '@/lib/query-cache'

/**
 * Warms the dashboard and profile caches so the app shell paints with data.
 *
 * Returns the loads so a caller can track them per step. Repeat calls reuse the
 * in-flight requests instead of firing the loaders again.
 */
export function prefetchSessionData(): Promise<unknown>[] {
  return [prefetch(fetchProfile), prefetch(fetchDashboard)]
}
