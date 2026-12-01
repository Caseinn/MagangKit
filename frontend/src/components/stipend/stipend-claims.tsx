import { CaretDownIcon, WalletIcon } from '@phosphor-icons/react'

import type { StipendClaim } from '@/types/stipend'

import { EmptyNotice } from '@/components/shared/empty-notice'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { formatDateRange, formatDateTime } from '@/lib/format'
import { claimDayCounts, claimTone } from '@/lib/stipend'
import { cn } from '@/lib/utils'

interface StipendClaimsProps {
  claims: StipendClaim[]
}

export function StipendClaims({ claims }: StipendClaimsProps) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex items-center px-4 py-3">
        <CardTitle className="text-sm font-semibold">Riwayat Pengajuan</CardTitle>
      </CardHeader>

      {claims.length === 0 ? (
        <EmptyNotice
          description="Uang Saku Muncul Setelah Periode Selesai"
          icon={WalletIcon}
          title="Belum Ada Pengajuan"
        />
      ) : (
        <ul className="flex flex-col divide-y">
          {claims.map((claim) => (
            <StipendClaimRow claim={claim} key={claim.period_start} />
          ))}
        </ul>
      )}
    </Card>
  )
}

function StipendClaimRow({ claim }: { claim: StipendClaim }) {
  const tone = claimTone(claim.result)

  return (
    <Collapsible asChild>
      <li>
        <CollapsibleTrigger className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium">
              {formatDateRange(claim.period_start, claim.period_end)}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {claim.present_days} dari {claim.total_working_days} Hari Hadir · {claim.payable_days}{' '}
              Hari Dibayar
            </span>
          </div>
          <span
            className={cn(
              'shrink-0 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
              tone.className,
            )}
          >
            {tone.label}
          </span>
          <CaretDownIcon
            className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180"
            weight="bold"
          />
        </CollapsibleTrigger>

        <CollapsibleContent>
          <div className="flex flex-col gap-3 border-t bg-muted/30 px-4 py-3">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-4">
              {claimDayCounts(claim).map((item) => (
                <div className="flex items-baseline justify-between gap-2" key={item.label}>
                  <dt className="text-xs text-muted-foreground">{item.label}</dt>
                  <dd
                    className={cn(
                      'text-sm font-semibold tabular-nums',
                      item.className ?? 'text-foreground',
                    )}
                  >
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
            {claim.submitted_at && (
              <p className="text-xs text-muted-foreground">
                Diajukan {formatDateTime(claim.submitted_at)}
              </p>
            )}
          </div>
        </CollapsibleContent>
      </li>
    </Collapsible>
  )
}
