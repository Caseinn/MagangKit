import {
  CheckCircleIcon,
  InfoIcon,
  SpinnerIcon,
  WarningIcon,
  XCircleIcon,
} from '@phosphor-icons/react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      icons={{
        error: <XCircleIcon className="size-4" strokeWidth={2} />,
        info: <InfoIcon className="size-4" strokeWidth={2} />,
        loading: <SpinnerIcon className="size-4 animate-spin" strokeWidth={2} />,
        success: <CheckCircleIcon className="size-4" strokeWidth={2} />,
        warning: <WarningIcon className="size-4" strokeWidth={2} />,
      }}
      style={
        {
          '--border-radius': 'var(--radius)',
          '--normal-bg': 'var(--popover)',
          '--normal-border': 'var(--border)',
          '--normal-text': 'var(--popover-foreground)',
        } as React.CSSProperties
      }
      theme="light"
      {...props}
    />
  )
}

export { Toaster }
