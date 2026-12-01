import type { AttendanceState } from '@/types/dashboard'

import { attendanceSwatch } from '@/lib/attendance'

const legendItems: { label: string; state: AttendanceState }[] = [
  { label: 'Hadir', state: 'present' },
  { label: 'Izin', state: 'leave' },
  { label: 'Tidak Hadir', state: 'absent' },
  { label: 'Libur Nasional/Provinsi', state: 'holiday' },
  { label: 'Libur Akhir Pekan', state: 'off_day' },
]

/** Renders the colour key under the attendance calendar. */
export function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3">
      {legendItems.map((item) => (
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground" key={item.state}>
          <span className={`size-2.5 rounded-sm ${attendanceSwatch(item.state)}`} />
          {item.label}
        </span>
      ))}
    </div>
  )
}
