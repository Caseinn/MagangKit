import { useSearchParams } from 'react-router'

const PERIOD_PARAM = 'bulan'
const DAY_PARAM = 'hari'

interface HistoryView {
  day: null | string
  period: null | string
  selectDay: (date: null | string, options?: SelectDayOptions) => void
  selectPeriod: (startDate: string) => void
}

interface SelectDayOptions {
  replace?: boolean
}

/**
 * Keeps the active Riwayat period and selected day in the URL.
 *
 * Storing them as query params lets a shared link open the same month and day,
 * a reload keep the current view, and the browser back/forward buttons restore
 * the previous selection.
 */
export function useHistoryView(): HistoryView {
  const [searchParams, setSearchParams] = useSearchParams()
  const day = searchParams.get(DAY_PARAM)
  const period = searchParams.get(PERIOD_PARAM)

  const update = (mutate: (next: URLSearchParams) => void, replace = false) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        mutate(next)
        return next
      },
      { replace },
    )
  }

  const selectPeriod = (startDate: string) => {
    if (startDate === period) {
      return
    }
    update((next) => {
      next.set(PERIOD_PARAM, startDate)
      next.delete(DAY_PARAM)
    })
  }

  const selectDay = (date: null | string, options: SelectDayOptions = {}) => {
    if (date === day) {
      return
    }
    update((next) => {
      if (date) {
        next.set(DAY_PARAM, date)
      } else {
        next.delete(DAY_PARAM)
      }
    }, options.replace)
  }

  return { day, period, selectDay, selectPeriod }
}
