export interface CurriculumGrade {
  grade: string
  subject: string
}

export interface MonthlyReport {
  curriculum_grades: CurriculumGrade[]
  end_date: string
  grades: Record<string, string>
  mentor_feedback: string
  start_date: string
  state: string
}
