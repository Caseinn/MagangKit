import type { GradedAspect } from '@/lib/monthly-report'

import { gradeLevel, gradeScale, orderedGrades } from '@/lib/monthly-report'
import { cn } from '@/lib/utils'

interface EvaluationAspectsProps {
  grades: Record<string, string>
}

export function EvaluationAspects({ grades }: EvaluationAspectsProps) {
  const aspects: GradedAspect[] = orderedGrades(grades)

  return (
    <section className="flex flex-1 flex-col rounded-lg border">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5">
        <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Aspek Penilaian
        </h3>
        <div className="flex shrink-0 items-center gap-1">
          {gradeScale.map((option) => (
            <span
              className="inline-flex size-6 items-center justify-center text-[10px] font-semibold text-muted-foreground"
              key={option.value}
              title={option.label}
            >
              {option.short}
            </span>
          ))}
        </div>
      </header>
      {aspects.length === 0 ? (
        <p className="px-3.5 py-6 text-center text-sm text-muted-foreground">
          Belum Ada Penilaian Aspek
        </p>
      ) : (
        <ul className="flex flex-1 flex-col divide-y">
          {aspects.map((item) => (
            <li
              className="flex flex-1 items-center justify-between gap-3 px-3.5 py-2"
              key={item.key}
            >
              <span className="flex min-w-0 flex-1 items-baseline gap-1.5 text-sm">
                <span className="shrink-0 text-muted-foreground tabular-nums">{item.number}.</span>
                <span className="wrap-break-words">{item.label}</span>
              </span>
              <GradeScale grade={item.grade} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function GradeScale({ grade }: { grade: string }) {
  const level = gradeLevel(grade)

  return (
    <div className="flex shrink-0 items-center gap-1">
      {gradeScale.map((option) => {
        const active = option.value === level?.value
        return (
          <span
            aria-current={active ? 'true' : undefined}
            className={cn(
              'inline-flex size-6 items-center justify-center rounded-md text-xs font-semibold tabular-nums',
              active ? option.className : 'text-muted-foreground/50',
            )}
            key={option.value}
            title={option.label}
          >
            {option.short}
          </span>
        )
      })}
    </div>
  )
}
