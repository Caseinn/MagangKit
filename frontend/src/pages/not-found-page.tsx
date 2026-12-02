import { WarningOctagonIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'

import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { NOT_FOUND_DESCRIPTION, NOT_FOUND_TITLE } from '@/lib/document-meta'

export function NotFoundPage() {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <EmptyState
        description={NOT_FOUND_DESCRIPTION}
        icon={WarningOctagonIcon}
        title={NOT_FOUND_TITLE}
      />
      <Button asChild className="self-center" variant="outline">
        <Link to="/">Kembali Ke Ringkasan</Link>
      </Button>
    </div>
  )
}
