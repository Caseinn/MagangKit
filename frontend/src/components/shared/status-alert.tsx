import { ArrowRightIcon, type Icon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export type AutomationAlertLook = Omit<StatusAlertLook, 'alertTone'>

export interface StatusAlertAction {
  disabled?: boolean
  label: string
  onClick: () => void
}

export interface StatusAlertIssue {
  key: string
  message: string
}

export interface StatusAlertLook {
  alertTone: StatusAlertTone
  heading: string
  icon: Icon
  panelClassName: string
  tileClassName: string
}

export type StatusAlertTone = 'active' | 'attention' | 'blocked'

interface StatusAlertProps {
  actions?: StatusAlertAction[]
  compactText: string
  description: string
  heading: string
  icon: Icon
  issues?: StatusAlertIssue[]
  panelClassName?: string
  tileClassName: string
  title: string
  tone: StatusAlertTone
}

/**
 * Renders one automation's health as a compact strip when healthy and as an
 * actionable panel when it needs attention, so every automation reads alike.
 */
export function StatusAlert({
  actions = [],
  compactText,
  description,
  heading,
  icon: Icon,
  issues = [],
  panelClassName,
  tileClassName,
  title,
  tone,
}: StatusAlertProps) {
  if (tone === 'active') {
    return (
      <Card className="flex-row items-center gap-3 px-4 py-2.5">
        <div
          className={cn(
            'flex size-7 shrink-0 items-center justify-center rounded-md',
            tileClassName,
          )}
        >
          <Icon className="size-4" weight="bold" />
        </div>
        <p className="min-w-0 flex-1 text-sm">
          <span className="font-medium">{title}</span>
          <span className="mx-1.5 text-muted-foreground">{'\u2014'}</span>
          <span className="text-muted-foreground">{compactText}</span>
        </p>
      </Card>
    )
  }

  return (
    <Card className={cn('gap-3 p-4', panelClassName)} role="alert">
      <div className="flex flex-wrap items-start gap-3">
        <div
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            tileClassName,
          )}
        >
          <Icon className="size-5" weight="bold" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm font-semibold">{heading}</span>
          <span className="text-xs text-muted-foreground">{description}</span>
        </div>
        {actions.length > 0 && (
          <div className="flex w-full shrink-0 items-center gap-2 pl-12 sm:w-auto sm:pl-0">
            {actions.map((action) => (
              <Button
                disabled={action.disabled}
                key={action.label}
                onClick={action.onClick}
                size="xs"
                variant="outline"
              >
                {action.label}
                <ArrowRightIcon weight="bold" />
              </Button>
            ))}
          </div>
        )}
      </div>

      {issues.length > 0 && (
        <ul className="flex flex-col gap-1.5 sm:pl-12">
          {issues.map((issue) => (
            <li className="flex items-start gap-2 text-xs" key={issue.key}>
              <span
                className={cn(
                  'mt-1.5 size-1 shrink-0 rounded-full',
                  tone === 'blocked' ? 'bg-red-500' : 'bg-amber-500',
                )}
              />
              {issue.message}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

/** Mirrors a scheduler attention panel while its automation report is loading. */
export function StatusAlertSkeleton() {
  return (
    <Card className="gap-3 p-4">
      <div className="flex flex-wrap items-start gap-3">
        <Skeleton className="size-9 shrink-0 rounded-lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Skeleton className="h-5 w-44 max-w-full" />
          <Skeleton className="h-3.5 w-64 max-w-full" />
        </div>
        <div className="flex w-full shrink-0 items-center pl-12 sm:w-auto sm:pl-0">
          <Skeleton className="h-6 w-20 rounded-md" />
        </div>
      </div>
      <ul className="flex flex-col gap-1.5 sm:pl-12">
        <li className="flex items-start gap-2">
          <Skeleton className="mt-1.5 size-1 shrink-0 rounded-full" />
          <Skeleton className="h-3.5 w-56 max-w-full" />
        </li>
      </ul>
    </Card>
  )
}
