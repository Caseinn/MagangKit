import { WalletIcon } from '@phosphor-icons/react'

import { EmptyState } from '@/components/shared/empty-state'
import { ErrorState } from '@/components/shared/error-state'
import { StipendClaims } from '@/components/stipend/stipend-claims'
import { StipendReadiness } from '@/components/stipend/stipend-readiness'
import { StipendSkeleton } from '@/components/stipend/stipend-skeleton'
import { StipendSummaryCards } from '@/components/stipend/stipend-summary-cards'
import { useStipend } from '@/hooks/use-stipend'

export function StipendPage() {
  const { data, error, isLoading } = useStipend()

  if (isLoading) {
    return <StipendSkeleton />
  }

  if (error) {
    return <ErrorState message={error} />
  }

  const claims = data?.claims ?? []

  if (claims.length === 0 && !data?.readiness) {
    return (
      <EmptyState
        description="Uang Saku Muncul Setelah Periode Pertama Selesai"
        icon={WalletIcon}
        title="Belum Ada Uang Saku"
      />
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      {data?.readiness && <StipendReadiness readiness={data.readiness} />}
      {claims.length > 0 && <StipendSummaryCards claims={claims} />}
      <StipendClaims claims={claims} />
    </div>
  )
}
