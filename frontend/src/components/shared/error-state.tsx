import { Card } from '@/components/ui/card'

interface ErrorStateProps {
  message: string
}

/** Renders a load failure in place of a screen's content. */
export function ErrorState({ message }: ErrorStateProps) {
  return <Card className="py-6 text-center text-sm text-muted-foreground">{message}</Card>
}
