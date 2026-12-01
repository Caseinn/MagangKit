import { QuotesIcon } from '@phosphor-icons/react'

interface EvaluationFeedbackProps {
  feedback: string
}

export function EvaluationFeedback({ feedback }: EvaluationFeedbackProps) {
  return (
    <section className="flex flex-col rounded-lg border">
      <header className="border-b px-3.5 py-2.5">
        <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Catatan Mentor
        </h3>
      </header>
      {feedback.trim() ? (
        <div className="flex gap-2.5 px-3.5 py-3">
          <QuotesIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" weight="fill" />
          <p className="text-sm leading-relaxed text-muted-foreground">{feedback.trim()}</p>
        </div>
      ) : (
        <p className="px-3.5 py-6 text-center text-sm text-muted-foreground">
          Mentor Belum Menulis Catatan
        </p>
      )}
    </section>
  )
}
