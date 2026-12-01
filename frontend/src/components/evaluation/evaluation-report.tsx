import { ExamIcon } from '@phosphor-icons/react'

import type { MonthlyReport } from '@/types/evaluation'

import { EvaluationAspects } from '@/components/evaluation/evaluation-aspects'
import { EvaluationCurriculumGrades } from '@/components/evaluation/evaluation-curriculum-grades'
import { EvaluationFeedback } from '@/components/evaluation/evaluation-feedback'
import { EmptyNotice } from '@/components/shared/empty-notice'
import { PeriodReportHeader } from '@/components/shared/period-report-header'
import { orderedGrades, reportStateTone } from '@/lib/monthly-report'

interface EvaluationReportProps {
  report: MonthlyReport
}

export function EvaluationReport({ report }: EvaluationReportProps) {
  const tone = reportStateTone(report.state)
  const hasAspects = orderedGrades(report.grades).length > 0

  return (
    <div className="flex flex-1 flex-col">
      <PeriodReportHeader
        badgeClassName={tone.className}
        badgeLabel={tone.label}
        endDate={report.end_date}
        startDate={report.start_date}
      />

      {!hasAspects && report.curriculum_grades.length === 0 && !report.mentor_feedback.trim() ? (
        <EmptyNotice
          description="Mentor Belum Mengisi Penilaian Periode Ini"
          icon={ExamIcon}
          title="Belum Ada Evaluasi"
        />
      ) : (
        <div className="grid flex-1 gap-3 p-4 lg:grid-cols-5">
          <div className="flex flex-col lg:col-span-3">
            <EvaluationAspects grades={report.grades} />
          </div>
          <div className="flex flex-col gap-3 lg:col-span-2">
            <EvaluationCurriculumGrades grades={report.curriculum_grades} />
            <EvaluationFeedback feedback={report.mentor_feedback} />
          </div>
        </div>
      )}
    </div>
  )
}
