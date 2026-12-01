export interface CurriculumMaterial {
  description: string
  duration_days_max: null | number
  duration_days_min: null | number
  id: string
  month: null | number
  sequence: null | number
  subject: string
  type: string
}

export interface CurriculumPeriod {
  end_date: string
  learning_focus: null | string
  materials: CurriculumMaterial[]
  month_number: null | number
  report_state: null | string
  source: string
  start_date: string
}

export interface CurriculumResponse {
  account: string
  periods: CurriculumPeriod[]
}
