import type { CurriculumGrade } from '@/types/evaluation'

import { gradeLevel } from '@/lib/monthly-report'
import { cn } from '@/lib/utils'

interface EvaluationCurriculumGradesProps {
  grades: CurriculumGrade[]
}

export function EvaluationCurriculumGrades({ grades }: EvaluationCurriculumGradesProps) {
  return (
    <section className="flex flex-col rounded-lg border">
      <header className="border-b px-3.5 py-2.5">
        <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Capaian Kurikulum
        </h3>
      </header>
      {grades.length === 0 ? (
        <p className="px-3.5 py-6 text-center text-sm text-muted-foreground">
          Belum Ada Capaian Kurikulum
        </p>
      ) : (
        <ul className="flex flex-col divide-y">
          {grades.map((item) => {
            const level = gradeLevel(item.grade)
            return (
              <li
                className="flex items-start justify-between gap-3 px-3.5 py-2.5"
                key={item.subject}
              >
                <span className="wrap-break-words min-w-0 flex-1 text-sm">{item.subject}</span>
                <span
                  className={cn(
                    'inline-flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold',
                    level ? level.className : 'bg-muted text-muted-foreground',
                  )}
                  title={level?.label}
                >
                  {level?.short ?? item.grade.slice(0, 2).toUpperCase()}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
