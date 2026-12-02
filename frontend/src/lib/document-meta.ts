import type { NavigationView } from '@/types/navigation'

export const SITE_NAME = 'Auto Absen MagangHub'

export const LOGIN_DESCRIPTION =
  'Masuk ke Auto Absen MagangHub dengan akun Siapkerja untuk mengaktifkan absen otomatis.'

export const NOT_FOUND_TITLE = 'Halaman Tidak Ditemukan'

export const NOT_FOUND_DESCRIPTION = 'Alamat yang Anda buka tidak tersedia di aplikasi ini.'

export const viewDescriptions: Record<NavigationView, string> = {
  'auto-attendance': 'Atur jam absen otomatis, teks laporan harian, dan status penjadwalan absen.',
  'auto-reminder': 'Atur pengingat absen lewat Telegram dan jadwal pengingat otomatis.',
  curriculum: 'Lihat kurikulum magang dan materi yang harus diselesaikan setiap periode.',
  dashboard: 'Ringkasan status absen, aktivitas terbaru, dan kesiapan automasi magang Anda.',
  evaluation: 'Lihat evaluasi mentor, aspek penilaian, dan umpan balik per periode magang.',
  history: 'Telusuri riwayat kehadiran magang per hari dalam kalender periode.',
  profile: 'Lihat profil peserta MagangHub beserta data penempatan magang.',
  settings: 'Kelola kredensial Siapkerja, Telegram, dan preferensi aplikasi.',
  stipend: 'Pantau klaim uang saku magang dan kesiapan pencairan per periode.',
}
