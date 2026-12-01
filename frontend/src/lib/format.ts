const shortMonthNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

const dayLabels: Record<string, string> = {
  friday: 'Jumat',
  monday: 'Senin',
  saturday: 'Sabtu',
  sunday: 'Minggu',
  thursday: 'Kamis',
  tuesday: 'Selasa',
  wednesday: 'Rabu',
}

/** Returns a comma-separated Indonesian list of weekday names, accepting English or Indonesian input. */
export function formatOffDays(days: string[]): string {
  if (days.length === 0) {
    return '\u2014'
  }
  return days
    .map((day) => {
      const key = day.trim().toLowerCase()
      return dayLabels[key] ?? humanizeEnum(day)
    })
    .join(', ')
}

const monthNames = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

/** Returns a date as ``Sabtu, 28 November 2026`` without relying on browser locale. */
export function formatDateLong(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) {
    return isoDate
  }
  return `${dayNames[date.getDay()]}, ${date.getDate()} ${monthNames[date.getMonth()]} ${date.getFullYear()}`
}

/** Returns a date range such as ``10 November – 9 Desember 2026``, repeating the year only when it changes. */
export function formatDateRange(start: string, end: string): string {
  const startDate = new Date(`${start}T00:00:00`)
  const endDate = new Date(`${end}T00:00:00`)
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return `${start} – ${end}`
  }
  const head =
    startDate.getFullYear() === endDate.getFullYear()
      ? `${startDate.getDate()} ${monthNames[startDate.getMonth()]}`
      : `${startDate.getDate()} ${monthNames[startDate.getMonth()]} ${startDate.getFullYear()}`
  return `${head} – ${endDate.getDate()} ${monthNames[endDate.getMonth()]} ${endDate.getFullYear()}`
}

/** Returns a date as ``10 Nov 2026`` without relying on browser locale. */
export function formatDateShort(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) {
    return isoDate
  }
  return `${date.getDate()} ${shortMonthNames[date.getMonth()]} ${date.getFullYear()}`
}

/** Returns a date and clock such as ``9 Des 2026, 16:00`` from an ISO timestamp. */
export function formatDateTime(isoDateTime: string): string {
  if (isoDateTime.length < 16) {
    return isoDateTime
  }
  return `${formatDateShort(isoDateTime.slice(0, 10))}, ${formatIsoTime(isoDateTime)}`
}

/** Returns the ``HH:MM`` part of an ISO timestamp, without shifting the timezone. */
export function formatIsoTime(isoDateTime: string): string {
  return isoDateTime.length >= 16 ? isoDateTime.slice(11, 16) : isoDateTime
}

/** Returns a month and year such as ``November 2026`` from an ISO date. */
export function formatMonthYear(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) {
    return isoDate
  }
  return `${monthNames[date.getMonth()]} ${date.getFullYear()}`
}

/** Returns a rounded share such as ``75% dari Total``, or the empty label when there is no total. */
export function formatShare(
  part: number,
  total: number,
  scope: string,
  emptyLabel: string,
): string {
  if (total === 0) {
    return emptyLabel
  }
  return `${Math.round((part / total) * 100)}% dari ${scope}`
}

/** Returns an API enum such as ``IN_PROGRESS`` as ``In Progress``. */
export function humanizeEnum(value: string): string {
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ')
}

/** Returns at most two uppercase initials from a person's name. */
export function initialsOf(name: string): string {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
  return initials || '?'
}

/** Returns today's local date in ``YYYY-MM-DD`` format. */
export function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}
