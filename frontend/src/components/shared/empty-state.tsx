import type { Icon } from '@phosphor-icons/react'

import { Card, CardContent } from '@/components/ui/card'

interface EmptyStateProps {
  description: string
  icon: Icon
  title: string
}

/** Renders a page-level empty state inside a full-height card. */
export function EmptyState({ description, icon: Icon, title }: EmptyStateProps) {
  return (
    <Card className="flex-1">
      <CardContent className="flex flex-1 flex-col items-center justify-center gap-3 py-20 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Icon className="size-6" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </CardContent>
    </Card>
  )
}
