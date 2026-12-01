import type { Icon } from '@phosphor-icons/react'

interface EmptyNoticeProps {
  description: string
  icon: Icon
  title: string
}

/** Renders a section-level empty message inside an already framed surface. */
export function EmptyNotice({ description, icon: Icon, title }: EmptyNoticeProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-16 text-center">
      <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" />
      </div>
      <p className="text-sm font-medium">{title}</p>
      <p className="text-xs text-muted-foreground">{description}</p>
    </div>
  )
}
