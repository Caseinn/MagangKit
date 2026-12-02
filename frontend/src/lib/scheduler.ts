export interface SchedulerResultStatus {
  label: string
  ok: boolean
}

/** Translates a Windows task exit code into a display status. */
export function schedulerResultStatus(result: null | number): SchedulerResultStatus {
  if (result === 0) {
    return { label: 'Berhasil', ok: true }
  }
  if (result === null || result === 267011) {
    return { label: 'Belum pernah dijalankan', ok: false }
  }
  if (result === 267009) {
    return { label: 'Sedang berjalan', ok: false }
  }
  return { label: `Gagal (kode ${result})`, ok: false }
}
