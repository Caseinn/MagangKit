import type {
  AbsenAutomationResponse,
  AbsenRunResult,
  DailyLogDefaults,
  ManualAbsenTexts,
} from '@/types/attendance-automation'
import type { CredentialStatus, LoginRequest } from '@/types/auth'
import type { CurriculumResponse } from '@/types/curriculum'
import type { DashboardResponse, SchedulerState } from '@/types/dashboard'
import type { MonthlyReport } from '@/types/evaluation'
import type { CalendarDay, CalendarResponse } from '@/types/history'
import type { MagangHubProfile } from '@/types/profile'
import type { ReminderChannelId, ReminderResponse, TestReminderResult } from '@/types/reminder'
import type { TelegramConfig, TelegramInput } from '@/types/settings'
import type { StipendResponse } from '@/types/stipend'

import { DAILY_LOG_MIN_LENGTH, missingDailyLogLabels } from '@/lib/attendance-automation'
import { todayIso } from '@/lib/format'
import { isValidTime } from '@/lib/time'

const PERIOD_BOUNDS = [
  { end_date: '2026-09-09', month_number: 1, start_date: '2026-08-10' },
  { end_date: '2026-10-09', month_number: 2, start_date: '2026-09-10' },
  { end_date: '2026-11-09', month_number: 3, start_date: '2026-10-10' },
  { end_date: '2026-12-09', month_number: 4, start_date: '2026-11-10' },
  { end_date: '2027-01-09', month_number: 5, start_date: '2026-12-10' },
  { end_date: '2027-02-09', month_number: 6, start_date: '2027-01-10' },
]

const MOCK_HOLIDAYS: Record<string, { name: string; scope: string }> = {
  '2026-08-17': { name: 'Proklamasi Kemerdekaan', scope: 'NATIONAL' },
  '2026-08-25': { name: 'Maulid Nabi Muhammad S.A.W.', scope: 'NATIONAL' },
  '2026-12-24': { name: 'Kelahiran Yesus Kristus', scope: 'NATIONAL' },
  '2026-12-25': { name: 'Kelahiran Yesus Kristus', scope: 'NATIONAL' },
  '2027-01-01': { name: 'Tahun Baru 2027 Masehi', scope: 'NATIONAL' },
  '2027-01-05': { name: 'Isra Mikraj Nabi Muhammad S.A.W.', scope: 'NATIONAL' },
  '2027-02-05': { name: 'Tahun Baru Imlek 2578 Kongzili', scope: 'NATIONAL' },
  '2027-02-06': { name: 'Tahun Baru Imlek 2578 Kongzili', scope: 'NATIONAL' },
}

const MOCK_LEAVE: Record<string, string> = {
  '2026-09-28': 'Saya tidak dapat hadir karena sedang kurang enak badan dan perlu beristirahat.',
  '2026-11-20':
    'Saya tidak dapat hadir bekerja pada hari tersebut karena sedang berada di Lampung untuk menghadiri acara wisuda teman.',
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const activePeriod = PERIOD_BOUNDS.find(
  (period) => todayIso() >= period.start_date && todayIso() <= period.end_date,
)

const MOCK_TODAY = activePeriod ? todayIso() : PERIOD_BOUNDS[3].start_date

function buildMockCalendar(): CalendarResponse {
  const rows: CalendarDay[] = []
  for (const period of PERIOD_BOUNDS) {
    const cursor = new Date(`${period.start_date}T00:00:00`)
    const end = new Date(`${period.end_date}T00:00:00`)
    while (cursor <= end) {
      const month = String(cursor.getMonth() + 1).padStart(2, '0')
      const day = String(cursor.getDate()).padStart(2, '0')
      rows.push(buildMockCalendarDay(`${cursor.getFullYear()}-${month}-${day}`))
      cursor.setDate(cursor.getDate() + 1)
    }
  }
  return {
    active_period: activePeriod?.start_date ?? PERIOD_BOUNDS[3].start_date,
    periods: PERIOD_BOUNDS,
    rows: rows.reverse(),
  }
}

function buildMockCalendarDay(date: string): CalendarDay {
  const weekday = new Date(`${date}T00:00:00`).getDay()
  const isWeekend = weekday === 0 || weekday === 6
  const holiday = MOCK_HOLIDAYS[date] ?? null
  const leave = MOCK_LEAVE[date] ?? null

  if (holiday) {
    return {
      activity_log: null,
      approval: '',
      clock_in: null,
      created_at: null,
      date,
      holiday: holiday.name,
      holiday_scope: holiday.scope,
      leave_reason: null,
      lesson_learned: null,
      obstacles: null,
      state: 'holiday',
    }
  }

  if (isWeekend) {
    return {
      activity_log: null,
      approval: '',
      clock_in: null,
      created_at: null,
      date,
      holiday: null,
      holiday_scope: null,
      leave_reason: null,
      lesson_learned: null,
      obstacles: null,
      state: 'off_day',
    }
  }

  if (leave) {
    return {
      activity_log: null,
      approval: 'APPROVED',
      clock_in: null,
      created_at: `${date}T08:12:31.401122+07:00`,
      date,
      holiday: null,
      holiday_scope: null,
      leave_reason: leave,
      lesson_learned: null,
      obstacles: null,
      state: 'leave',
    }
  }

  if (date > MOCK_TODAY) {
    return {
      activity_log: null,
      approval: '',
      clock_in: null,
      created_at: null,
      date,
      holiday: null,
      holiday_scope: null,
      leave_reason: null,
      lesson_learned: null,
      obstacles: null,
      state: 'future',
    }
  }

  if (date === MOCK_TODAY) {
    return {
      activity_log: null,
      approval: '',
      clock_in: null,
      created_at: null,
      date,
      holiday: null,
      holiday_scope: null,
      leave_reason: null,
      lesson_learned: null,
      obstacles: null,
      state: 'not_yet',
    }
  }

  const approved = date < '2026-11-30'
  return {
    activity_log: mockActivity(date),
    approval: approved ? 'APPROVED' : 'SUBMITTED',
    clock_in: null,
    created_at: `${date}T14:${String((Number(date.slice(8, 10)) * 7) % 60).padStart(2, '0')}:11.204512+07:00`,
    date,
    holiday: null,
    holiday_scope: null,
    leave_reason: null,
    lesson_learned: 'Memahami penerapan materi pada pekerjaan harian divisi.',
    obstacles: 'Masih perlu memperdalam pemahaman pada bagian konfigurasi lanjutan.',
    state: 'present',
  }
}

function mockActivity(date: string): string {
  return `Pada tanggal ${date}, melakukan self-learning dan pengerjaan tugas divisi sesuai rencana belajar yang sudah disusun bersama mentor.`
}

const MOCK_CALENDAR: CalendarResponse = buildMockCalendar()

const MOCK_DASHBOARD: DashboardResponse = {
  clock_in_time: '16:00',
  pending: {
    count: 2,
    earliest_date: '2026-11-30',
  },
  readiness: {
    issues: [],
    ready: true,
  },
  recent: [
    {
      approval: 'SUBMITTED',
      clock_in: null,
      created_at: '2026-12-01T15:26:48.756201+07:00',
      date: '2026-12-01',
      holiday: null,
      leave_reason: null,
      state: 'present',
    },
    {
      approval: 'SUBMITTED',
      clock_in: null,
      created_at: '2026-11-30T11:15:33.939511+07:00',
      date: '2026-11-30',
      holiday: null,
      leave_reason: null,
      state: 'present',
    },
    {
      approval: '',
      clock_in: null,
      created_at: null,
      date: '2026-11-29',
      holiday: null,
      leave_reason: null,
      state: 'off_day',
    },
    {
      approval: '',
      clock_in: null,
      created_at: null,
      date: '2026-11-28',
      holiday: null,
      leave_reason: null,
      state: 'off_day',
    },
    {
      approval: 'APPROVED',
      clock_in: null,
      created_at: '2026-11-27T14:01:51.866121+07:00',
      date: '2026-11-27',
      holiday: null,
      leave_reason: null,
      state: 'present',
    },
  ],
  summary: {
    absent_days: 0,
    end_date: '2026-12-09',
    holiday_days: 0,
    leave_days: 1,
    month_number: 4,
    off_days: 6,
    present_days: 15,
    start_date: '2026-11-10',
    total_days: 16,
  },
  today: {
    can_absen: true,
    created_at: null,
    date: MOCK_TODAY,
    skip_reason: null,
    state: 'not_yet',
  },
}

const MOCK_PROFILE: MagangHubProfile = {
  active: true,
  batch_name: '1',
  company: 'PT. Bank Syariah Indonesia.tbk',
  company_address: 'Gedung The Tower Jl. Gatot Subroto No.27',
  email: 'ditorifki.irawan@gmail.com',
  end_date: '2027-02-09',
  id: '8bee3d0a-1849-40da-ae9c-4eca1ed5920e',
  job_role: 'Junior IT Intern',
  latitude: '-6.2253422',
  location: 'KOTA ADM. JAKARTA SELATAN',
  longitude: '106.8175149',
  mentor_email: 'irfanlauzan@gmail.com',
  mentor_name: 'Nanda Irfan Lauzan',
  name: 'Dito Rifki Irawan',
  off_days: ['SATURDAY', 'SUNDAY'],
  photo_url:
    'https://api.kemnaker.go.id/profile/v1/profiles/1f7e1b3b-236c-461f-a8f0-9d237c607a95/picture',
  province_code: '31',
  province_name: 'DKI JAKARTA',
  start_date: '2026-08-10',
}

const MOCK_CURRICULUM: CurriculumResponse = {
  account: '8bee3d0a-1849-40da-ae9c-4eca1ed5920e',
  periods: [
    {
      end_date: '2026-09-09',
      learning_focus: null,
      materials: [
        {
          description:
            'Dua minggu pertama difokuskan pada orientasi komprehensif mengenai visi, misi, nilai budaya (company values), peraturan internal perusahaan, dan office tour. Selanjutnya, peserta langsung diselaraskan ke dalam divisi masing-masing untuk berkenalan dengan tim, mendapatkan akun/alat kerja digital, serta menerima penjelasan mendalam mengenai alur koordinasi divisi dan rincian tanggung jawab kerja (job description) mereka selama 6 bulan ke depan.',
          duration_days_max: 14,
          duration_days_min: 1,
          id: 'a24167f6-a2da-40e5-81fa-6fabafa9dc67',
          month: 1,
          sequence: 1,
          subject: 'Company Orientation, Workflow & Team Intro',
          type: 'practice',
        },
        {
          description:
            'Peserta resmi mulai bekerja secara hands-on! Dalam rentang 14 hari ini, peserta mengeksekusi tugas atau proyek riil pertama mereka yang berskala ringan hingga sedang. Sembari bekerja, mentor memberikan bimbingan intensif mengenai etika komunikasi profesional (cara berkirim email, melapor progres, dan bertanya yang efektif) serta teknik manajemen waktu (seperti skala prioritas) agar tugas harian selesai tepat waktu tanpa kewalahan.',
          duration_days_max: 14,
          duration_days_min: 1,
          id: 'a24167f6-a498-48c1-87d3-a83687ba62d6',
          month: 1,
          sequence: 7,
          subject: 'First Assignment, Professional Communication & Time Management',
          type: 'practice',
        },
      ],
      month_number: 1,
      report_state: 'COMPLETED',
      source: 'MAGANGHUB',
      start_date: '2026-08-10',
    },
    {
      end_date: '2026-10-09',
      learning_focus: null,
      materials: [
        {
          description:
            'Dua minggu ini difokuskan pada evaluasi hasil kinerja bulan pertama melalui sesi diskusi satu-lawan-satu (one-on-one) bersama mentor untuk membahas ruang perbaikan kerja dengan mengedepankan growth mindset. Setelah itu, peserta dilibatkan dalam tugas kolaboratif di dalam divisi untuk memahami dinamika kelompok dan melihat bagaimana peran harian mereka saling terhubung dengan pekerjaan anggota tim lainnya.',
          duration_days_max: 14,
          duration_days_min: 1,
          id: 'a24167f6-a64c-46ce-a6c2-aca0901f0d63',
          month: 2,
          sequence: 2,
          subject: 'Performance Evaluation, Feedback & Teamwork',
          type: 'practice',
        },
        {
          description:
            'Dalam periode 14 hari ini, peserta dibekali kemampuan berpikir kritis untuk mendeteksi kendala operasional harian dan merumuskan alternatif solusinya secara logis menggunakan metode analisis sederhana sebelum melapor ke mentor. Sesi ini ditutup dengan pelatihan komunikasi visual, di mana peserta belajar menyusun draf presentasi laporan hasil kerja bulanan mereka dan memaparkannya dalam rapat internal divisi.',
          duration_days_max: 14,
          duration_days_min: 1,
          id: 'a24167f6-a81b-4ead-8842-dd78f2c285b4',
          month: 2,
          sequence: 8,
          subject: 'Problem Solving in Action & Reporting Skills',
          type: 'practice',
        },
      ],
      month_number: 2,
      report_state: 'COMPLETED',
      source: 'MAGANGHUB',
      start_date: '2026-09-10',
    },
    {
      end_date: '2026-11-09',
      learning_focus: null,
      materials: [
        {
          description:
            'Dua minggu yang difokuskan pada peningkatan keahlian teknis (hard skills) spesifik divisi melalui bimbingan praktisi senior atau modul internal mengenai standar industri. Selain itu, peserta diajarkan dasar-dasar literasi data agar mampu mengolah data hasil kerja riil divisi mereka menggunakan spreadsheet sehingga setiap usulan kerja ke depannya selalu didasari oleh fakta kuantitatif.',
          duration_days_max: 14,
          duration_days_min: 1,
          id: 'a24167f6-a9c3-4ac2-8344-881d835b346e',
          month: 3,
          sequence: 3,
          subject: 'Technical Deep Dive & Data-Driven Mindset',
          type: 'practice',
        },
        {
          description:
            'Rentang 14 hari untuk mengoptimalkan penggunaan alat kerja digital penunjang divisi (seperti Excel, Trello, atau sistem pelacakan tugas internal) agar semua progres kerja terorganisasi dengan rapi. Periode ini diakhiri dengan sesi evaluasi besar paruh waktu (3 bulan berjalan), di mana peserta mempresentasikan pencapaian, kendala, dan rencana kerja mereka untuk 3 bulan ke depan di hadapan mentor dan HRD.',
          duration_days_max: 14,
          duration_days_min: 1,
          id: 'a24167f6-ac16-4a31-af6e-7ca832e688ca',
          month: 3,
          sequence: 9,
          subject: 'Digital Tools Optimization & Mid-Term Review',
          type: 'practice',
        },
      ],
      month_number: 3,
      report_state: 'COMPLETED',
      source: 'MAGANGHUB',
      start_date: '2026-10-10',
    },
    {
      end_date: '2026-12-09',
      learning_focus: null,
      materials: [
        {
          description:
            'Dua minggu yang didedikasikan untuk mengeksplorasi fitur lanjutan pada perangkat lunak harian atau pemanfaatan teknologi AI secara aman untuk mengotomatiskan tugas operasional divisi yang berulang (repetitive tasks). Peserta juga ditantang melakukan curah pendapat (brainstorming) guna menyusun satu usulan perbaikan sistem kerja (improvement proposal) skala kecil yang dapat meningkatkan efisiensi tim.',
          duration_days_max: 14,
          duration_days_min: 1,
          id: 'a24167f6-ae26-4c4c-befc-16e9f7e257d5',
          month: 4,
          sequence: 4,
          subject: 'Advanced Tools, Automation & Innovation Ideas',
          type: 'practice',
        },
        {
          description:
            'Periode 14 hari untuk membekali peserta dengan strategi mengelola stres dan beban kerja di bawah tekanan tenggat waktu agar performa tetap stabil tanpa mengalami kejenuhan (burnout). Materi juga dilengkapi dengan pendalaman etika bisnis, pentingnya menjaga kerahasiaan data divisi (data privacy) sesuai aturan NDA, dan kepatuhan terhadap SOP divisi agar peserta bekerja dengan integritas penuh.',
          duration_days_max: 14,
          duration_days_min: 1,
          id: 'a24167f6-afd6-4a8d-a87c-a6dd7c5981fc',
          month: 4,
          sequence: 10,
          subject: 'Work-Life Balance & Operational Compliance',
          type: 'practice',
        },
      ],
      month_number: 4,
      report_state: null,
      source: 'MAGANGHUB',
      start_date: '2026-11-10',
    },
    {
      end_date: '2027-01-09',
      learning_focus: null,
      materials: [
        {
          description:
            'Dua minggu pengujian kemandirian di mana peserta diberikan kepercayaan penuh (ownership) untuk mengeksekusi proyek divisi atau tugas operasional tertentu dengan pengawasan minimal. Selain itu, peserta dilatih mengambil inisiatif kepemimpinan praktis, seperti ditunjuk secara bergilir untuk mengarahkan jalannya koordinasi atau memimpin jalannya rapat mingguan (weekly meeting) divisi.',
          duration_days_max: 14,
          duration_days_min: 1,
          id: 'a24167f6-b181-4036-a7d3-3a7ea596e8d8',
          month: 5,
          sequence: 5,
          subject: 'Independent Task Execution & Leadership Initiative',
          type: 'practice',
        },
        {
          description:
            'Dalam periode 14 hari ini, peserta diajarkan keterampilan interpersonal untuk mengelola perbedaan pendapat profesional atau kendala tim secara dewasa dan solutif. Setelah itu, peserta mulai melakukan bimbingan intensif (coaching) bersama mentor untuk menyusun draf awal laporan proyek akhir (Final Project Report) yang merangkum seluruh portofolio dan kontribusi nyata mereka selama magang.',
          duration_days_max: 14,
          duration_days_min: 1,
          id: 'a24167f6-b32d-41c1-a271-c9111dc06008',
          month: 5,
          sequence: 11,
          subject: 'Conflict Resolution & Final Project Preparation',
          type: 'practice',
        },
      ],
      month_number: 5,
      report_state: null,
      source: 'MAGANGHUB',
      start_date: '2026-12-10',
    },
    {
      end_date: '2027-02-09',
      learning_focus: null,
      materials: [
        {
          description:
            'Dua minggu krusial bagi peserta untuk menyelesaikan sisa proyek akhir divisi dan menuntaskan backlog kerja harian mereka. Fokus utama lainnya adalah menyusun dokumen serah terima pekerjaan (handover document) yang sistematis, termasuk merapikan seluruh file dan aset digital divisi ke folder bersama, agar pekerjaan tersebut dapat dilanjutkan dengan mudah oleh anggota tim atau pemagang berikutnya.',
          duration_days_max: 14,
          duration_days_min: 1,
          id: 'a24167f6-b4f3-4631-a731-61e3c4ac966b',
          month: 6,
          sequence: 6,
          subject: 'Final Task Optimization & Work Handover',
          type: 'practice',
        },
        {
          description:
            'Periode 14 hari terakhir program magang. Peserta mengadakan sesi berbagi pengetahuan (knowledge sharing) di hadapan internal tim untuk membagikan wawasan teknis yang mereka temukan di lapangan, dilanjutkan dengan presentasi laporan akhir kontribusi mereka di depan mentor dan manajemen. Program ditutup dengan evaluasi akhir dari perusahaan, penyerahan sertifikat kelulusan, surat rekomendasi kerja, dan acara perpisahan resmi.',
          duration_days_max: 14,
          duration_days_min: 1,
          id: 'a24167f6-b6a6-45a9-a5ba-ee3ef68fea9b',
          month: 6,
          sequence: 12,
          subject: 'Knowledge Sharing, Final Presentation & Graduation',
          type: 'practice',
        },
      ],
      month_number: 6,
      report_state: null,
      source: 'MAGANGHUB',
      start_date: '2027-01-10',
    },
  ],
}

const MOCK_EVALUATION: MonthlyReport[] = [
  {
    curriculum_grades: [
      { grade: 'EXCELLENT', subject: 'Technical Deep Dive & Data-Driven Mindset' },
      { grade: 'EXCELLENT', subject: 'Digital Tools Optimization & Mid-Term Review' },
    ],
    end_date: '2026-11-09',
    grades: {
      adaptability: 'EXCELLENT',
      attendance_discipline: 'EXCELLENT',
      attitude: 'EXCELLENT',
      communication: 'EXCELLENT',
      initiative_responsibility: 'EXCELLENT',
      productivity: 'EXCELLENT',
      teamwork: 'EXCELLENT',
      technical_knowledge: 'EXCELLENT',
    },
    mentor_feedback:
      'yang bersangkutan sudah mempresentasikan self learning (pemahaman berkembang) dan aktivitas magang yang dibutuhkan oleh unit kerja. ',
    start_date: '2026-10-10',
    state: 'COMPLETED',
  },
  {
    curriculum_grades: [
      { grade: 'EXCELLENT', subject: 'Performance Evaluation, Feedback & Teamwork' },
      { grade: 'EXCELLENT', subject: 'Problem Solving in Action & Reporting Skills' },
    ],
    end_date: '2026-10-09',
    grades: {
      adaptability: 'EXCELLENT',
      attendance_discipline: 'EXCELLENT',
      attitude: 'EXCELLENT',
      communication: 'EXCELLENT',
      initiative_responsibility: 'EXCELLENT',
      productivity: 'EXCELLENT',
      teamwork: 'EXCELLENT',
      technical_knowledge: 'EXCELLENT',
    },
    mentor_feedback:
      'Menunjukkan kemauan belajar yang baik, proaktif, dan mampu menyelesaikan tugas dengan cukup baik.',
    start_date: '2026-09-10',
    state: 'COMPLETED',
  },
  {
    curriculum_grades: [
      { grade: 'GOOD', subject: 'Company Orientation, Workflow & Team Intro' },
      {
        grade: 'EXCELLENT',
        subject: 'First Assignment, Professional Communication & Time Management',
      },
    ],
    end_date: '2026-09-09',
    grades: {
      adaptability: 'GOOD',
      attendance_discipline: 'EXCELLENT',
      attitude: 'GOOD',
      communication: 'GOOD',
      initiative_responsibility: 'EXCELLENT',
      productivity: 'EXCELLENT',
      teamwork: 'GOOD',
      technical_knowledge: 'EXCELLENT',
    },
    mentor_feedback:
      'Perubahan signifikan selama first month dari sisi self learning dan pemahaman terhadap tugas magang.',
    start_date: '2026-08-10',
    state: 'COMPLETED',
  },
]

const MOCK_BANK_ACCOUNT = {
  account_holder_name: 'DITO RIFKI IRAWAN',
  account_number: '******7303',
  bank_code: 'BSI',
  bank_name: 'PT. Bank Syariah Indonesia Tbk',
}

const MOCK_STIPEND: StipendResponse = {
  claims: [
    {
      absent_days: 0,
      bank_account: MOCK_BANK_ACCOUNT,
      ineligible_days: 0,
      missing_days: 1,
      paid_leave_days: 0,
      payable_days: 20,
      period_end: '2026-11-09',
      period_start: '2026-10-10',
      present_days: 20,
      rejected_days: 0,
      result: 'PAYMENT_DUE',
      submitted_at: '2026-11-09T21:14:06.487154+07:00',
      total_working_days: 21,
      unpaid_leave_days: 0,
    },
    {
      absent_days: 0,
      bank_account: MOCK_BANK_ACCOUNT,
      ineligible_days: 0,
      missing_days: 1,
      paid_leave_days: 1,
      payable_days: 21,
      period_end: '2026-10-09',
      period_start: '2026-09-10',
      present_days: 20,
      rejected_days: 0,
      result: 'PAYMENT_DUE',
      submitted_at: '2026-10-09T17:20:47.511894+07:00',
      total_working_days: 22,
      unpaid_leave_days: 0,
    },
    {
      absent_days: 0,
      bank_account: MOCK_BANK_ACCOUNT,
      ineligible_days: 0,
      missing_days: 0,
      paid_leave_days: 0,
      payable_days: 21,
      period_end: '2026-09-09',
      period_start: '2026-08-10',
      present_days: 21,
      rejected_days: 0,
      result: 'PAYMENT_DUE',
      submitted_at: '2026-09-09T22:00:38.29942+07:00',
      total_working_days: 21,
      unpaid_leave_days: 0,
    },
  ],
  readiness: {
    blockers: [
      {
        code: 'SUBMISSION_WINDOW_CLOSED',
        dates: [],
        message:
          'Pengajuan pembayaran uang saku hanya dapat dikirim dalam periode pengajuan yang ditentukan.',
      },
      {
        code: 'ATTENDANCE_PENDING_APPROVAL',
        dates: ['2026-11-30', '2026-12-01'],
        message: 'Masih ada kehadiran yang menunggu keputusan Mentor.',
      },
      {
        code: 'MONTHLY_REPORT_INCOMPLETE',
        dates: [],
        message: 'Evaluasi bulanan untuk periode ini belum diselesaikan.',
      },
    ],
    period_end: '2026-12-09',
    period_start: '2026-11-10',
    ready: false,
    window: {
      closes_at: '2026-12-11T23:59:59.999999999+07:00',
      is_open: false,
      opens_at: '2026-12-09T16:00:00+07:00',
    },
  },
}

let mockSchedulerState: SchedulerState = 'missing'

const MOCK_REMINDER: ReminderResponse = {
  channels: [
    {
      configured: false,
      detail: 'Bot token dan chat id diisi di Pengaturan.',
      id: 'telegram',
      label: 'Telegram',
      testable: true,
    },
    {
      configured: true,
      detail: 'Pengingat tampil sebagai notifikasi Windows di perangkat ini.',
      id: 'windows',
      label: 'Notifikasi Windows',
      testable: true,
    },
  ],
  last_run_at: '2026-12-01T21:00:04.118472+07:00',
  last_run_sent: true,
  next_run_at: '2026-12-02T16:00:00+07:00',
  get scheduler_state() {
    return mockSchedulerState
  },
  times: ['16:00', '21:00'],
}

const MOCK_DAILY_LOG_DEFAULTS: DailyLogDefaults = {
  activity_log: '',
  lesson_learned: '',
  obstacles: '',
}

const MOCK_ABSEN_AUTOMATION: AbsenAutomationResponse = {
  clock_in_time: '16:00',
  daily_log: MOCK_DAILY_LOG_DEFAULTS,
  issues: [],
  last_run_at: '2026-12-01T16:00:03.882341+07:00',
  last_run_status: 'sent',
  next_run_at: '2026-12-02T16:00:00+07:00',
  get scheduler_state() {
    return mockSchedulerState
  },
  get telegram_configured() {
    return mockTelegram.configured
  },
  today: {
    approval: '',
    clock_in: null,
    created_at: null,
    date: MOCK_TODAY,
    holiday: null,
    leave_reason: null,
    state: 'not_yet',
  },
}

/** Returns the automatic attendance setup, defaults, and today's state. */
export async function fetchAbsenAutomation(): Promise<AbsenAutomationResponse> {
  await delay(320)
  return MOCK_ABSEN_AUTOMATION
}

/** Returns the attendance calendar covering every internship period. */
export async function fetchCalendar(): Promise<CalendarResponse> {
  await delay(320)
  return MOCK_CALENDAR
}

/** Returns the curriculum of every internship period. */
export async function fetchCurriculum(): Promise<CurriculumResponse> {
  await delay(320)
  return MOCK_CURRICULUM
}

/** Returns every block the Ringkasan screen needs in one payload. */
export async function fetchDashboard(): Promise<DashboardResponse> {
  await delay(300)
  return MOCK_DASHBOARD
}

/** Returns the monthly mentor evaluations, newest first. */
export async function fetchEvaluation(): Promise<MonthlyReport[]> {
  await delay(340)
  return MOCK_EVALUATION
}

/** Returns the authenticated participant's MagangHub profile. */
export async function fetchProfile(): Promise<MagangHubProfile> {
  await delay(300)
  return MOCK_PROFILE
}

/** Returns the reminder schedule, channel, and last run. */
export async function fetchReminder(): Promise<ReminderResponse> {
  await delay(320)
  return MOCK_REMINDER
}

/**
 * Returns whether the OS scheduler holds the attendance task.
 *
 * The state is read by the Panel API, not the engine. The mock flips it with
 * {@link setSchedulerEnabled} so the activation flow stays reachable until the
 * real registration endpoint exists.
 */
export async function fetchSchedulerState(): Promise<SchedulerState> {
  return mockSchedulerState
}

/** Returns the allowance claims and the readiness of the next claim. */
export async function fetchStipend(): Promise<StipendResponse> {
  await delay(330)
  return MOCK_STIPEND
}

/** Sends today's attendance. Wired to the Panel API once it exists. */
export async function runAbsen(): Promise<void> {
  throw new Error('Belum Tersambung ke Server Panel')
}

/** Runs the automatic attendance now and returns what the engine reported. */
export async function runAbsenNow(): Promise<AbsenRunResult> {
  await delay(680)
  return {
    date: MOCK_ABSEN_AUTOMATION.today.date,
    message: 'Belum Tersambung ke Server Panel',
    sent: false,
  }
}

/** Sends a test reminder through the given channel. */
export async function sendTestReminder(channelId: ReminderChannelId): Promise<TestReminderResult> {
  await delay(620)
  const channel = MOCK_REMINDER.channels.find((item) => item.id === channelId)
  if (!channel) {
    return { message: 'Saluran notifikasi tidak dikenal', sent: false }
  }
  if (!channel.configured) {
    return { message: `Notifikasi ${channel.label} belum dikonfigurasi`, sent: false }
  }
  return { message: `Pesan tes terkirim lewat ${channel.label}`, sent: true }
}

/** Registers or removes the attendance task in the OS scheduler. */
export async function setSchedulerEnabled(enabled: boolean): Promise<SchedulerState> {
  await delay(520)
  mockSchedulerState = enabled ? 'active' : 'missing'
  return mockSchedulerState
}

/** Sends today's attendance using text typed in the manual form. */
export async function submitManualAbsen(texts: ManualAbsenTexts): Promise<void> {
  const short = missingDailyLogLabels(texts)
  if (short.length > 0) {
    throw new Error(`Minimal ${DAILY_LOG_MIN_LENGTH} karakter: ${short.join(', ')}`)
  }
  throw new Error('Belum Tersambung ke Server Panel')
}

/** Replaces the automatic attendance clock-in time and returns the refreshed setup. */
export async function updateClockInTime(time: string): Promise<AbsenAutomationResponse> {
  await delay(420)
  if (!isValidTime(time)) {
    throw new Error('Jam absen tidak valid, gunakan format HH:MM')
  }
  MOCK_ABSEN_AUTOMATION.clock_in_time = time.trim()
  return MOCK_ABSEN_AUTOMATION
}

/** Replaces the daily log defaults used by the automatic attendance. */
export async function updateDailyLogDefaults(
  defaults: DailyLogDefaults,
): Promise<AbsenAutomationResponse> {
  await delay(420)
  const short = missingDailyLogLabels(defaults)
  if (short.length > 0) {
    throw new Error(`Minimal ${DAILY_LOG_MIN_LENGTH} karakter: ${short.join(', ')}`)
  }
  MOCK_ABSEN_AUTOMATION.daily_log = {
    activity_log: defaults.activity_log.trim(),
    lesson_learned: defaults.lesson_learned.trim(),
    obstacles: defaults.obstacles.trim(),
  }
  return MOCK_ABSEN_AUTOMATION
}

/** Replaces the reminder clock times and returns the refreshed reminder. */
export async function updateReminderTimes(times: string[]): Promise<ReminderResponse> {
  await delay(420)
  const unique = [...new Set(times.map((time) => time.trim()).filter(Boolean))]
  if (unique.length === 0) {
    throw new Error('Minimal satu jam pengingat')
  }
  const invalid = unique.filter((time) => !isValidTime(time))
  if (invalid.length > 0) {
    throw new Error(`Jam pengingat tidak valid: ${invalid.join(', ')}`)
  }
  MOCK_REMINDER.times = [...unique].sort()
  return MOCK_REMINDER
}

const CREDENTIAL_KEY = 'auto-absen.credential'

function readStoredCredential(): CredentialStatus | null {
  try {
    const raw = window.localStorage.getItem(CREDENTIAL_KEY)
    return raw ? (JSON.parse(raw) as CredentialStatus) : null
  } catch {
    return null
  }
}

function writeStoredCredential(status: CredentialStatus | null): void {
  try {
    if (status) {
      window.localStorage.setItem(CREDENTIAL_KEY, JSON.stringify(status))
    } else {
      window.localStorage.removeItem(CREDENTIAL_KEY)
    }
  } catch {
    return
  }
}

let mockCredential: CredentialStatus = readStoredCredential() ?? {
  configured: false,
  username: '',
}

let mockTelegram: TelegramConfig = {
  chat_id: '',
  configured: false,
  token_hint: '',
}

/** Removes the stored Siapkerja credential. */
export async function clearCredentials(): Promise<CredentialStatus> {
  await delay(240)
  mockCredential = { configured: false, username: '' }
  writeStoredCredential(null)
  return mockCredential
}

/** Removes the stored Telegram bot token and chat id. */
export async function clearTelegramConfig(): Promise<TelegramConfig> {
  await delay(240)
  mockTelegram = { chat_id: '', configured: false, token_hint: '' }
  return mockTelegram
}

/**
 * Returns whether a Siapkerja credential is already stored.
 *
 * Once the local API exists this is answered by reading the OS keyring,
 * never by the engine. The mock mirrors the keyring with local storage so a
 * remembered device survives a reload.
 */
export async function fetchCredentialStatus(): Promise<CredentialStatus> {
  return mockCredential
}

/** Returns the Telegram bot settings. */
export async function fetchTelegramConfig(): Promise<TelegramConfig> {
  await delay(300)
  return mockTelegram
}

/**
 * Validates a credential pair against Siapkerja SSO and stores it.
 *
 * The mock rejects the literal password ``salah`` so the failure path stays
 * reachable until the local API performs a real login.
 */
export async function login(request: LoginRequest): Promise<CredentialStatus> {
  await delay(620)
  if (request.password === 'salah') {
    throw new Error('Email/username atau password tidak cocok')
  }
  mockCredential = { configured: true, username: request.username.trim() }
  writeStoredCredential(request.remember ? mockCredential : null)
  return mockCredential
}

/**
 * Returns the credential status known at startup, without a round-trip.
 *
 * The mock reads it from local storage synchronously, so the shell can decide
 * between login and Panel on the first paint instead of flashing a skeleton.
 */
export function readCredentialStatus(): CredentialStatus {
  return mockCredential
}

/**
 * Saves the Telegram bot token and chat id.
 *
 * The token is kept out of the payload on the way back: only a hint is
 * returned so the form never re-renders the secret it was just given.
 */
export async function saveTelegramConfig(input: TelegramInput): Promise<TelegramConfig> {
  await delay(460)
  const token = input.token.trim()
  const chatId = input.chat_id.trim()
  if (!token && !mockTelegram.configured) {
    throw new Error('Token bot Telegram wajib diisi')
  }
  if (!chatId) {
    throw new Error('Chat id Telegram wajib diisi')
  }
  mockTelegram = {
    chat_id: chatId,
    configured: true,
    token_hint: token ? `${token.slice(0, 6)}\u2026${token.slice(-4)}` : mockTelegram.token_hint,
  }
  return mockTelegram
}
