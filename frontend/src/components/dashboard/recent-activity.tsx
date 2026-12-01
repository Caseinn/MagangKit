import { ArrowRightIcon } from '@phosphor-icons/react'

import type { DailyActivity } from '@/types/dashboard'

import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { attendanceTone } from '@/lib/attendance'
import { formatDateLong, formatIsoTime } from '@/lib/format'
import { cn } from '@/lib/utils'

interface RecentActivityProps {
  activity: DailyActivity[]
  isLoading: boolean
  onSeeAll: () => void
}

export function RecentActivity({ activity, isLoading, onSeeAll }: RecentActivityProps) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex items-center px-4 py-3">
        <CardTitle className="text-sm font-semibold">Aktivitas Terakhir</CardTitle>
      </CardHeader>

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-4">Tanggal</TableHead>
            <TableHead className="w-24">Dicatat</TableHead>
            <TableHead className="w-32 pr-4">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading &&
            Array.from({ length: 5 }).map((_, index) => (
              <TableRow className="hover:bg-transparent" key={index}>
                <TableCell className="pl-4">
                  <Skeleton className="h-5 w-52" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-10" />
                </TableCell>
                <TableCell className="pr-4">
                  <Skeleton className="h-5 w-20 rounded-full" />
                </TableCell>
              </TableRow>
            ))}

          {!isLoading &&
            activity.map((item) => {
              const tone = attendanceTone(item.state)
              return (
                <TableRow className="hover:bg-transparent" key={item.date}>
                  <TableCell className="pl-4">{formatDateLong(item.date)}</TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">
                    {item.created_at ? formatIsoTime(item.created_at) : '\u2014'}
                  </TableCell>
                  <TableCell className="pr-4">
                    <span
                      className={cn(
                        'inline-flex w-24 justify-center rounded-full px-2 py-0.5 text-xs font-medium',
                        tone.className,
                      )}
                    >
                      {tone.label}
                    </span>
                  </TableCell>
                </TableRow>
              )
            })}
        </TableBody>
      </Table>

      <CardFooter className="justify-end border-t px-4 py-2">
        <Button
          className="-mr-2 text-muted-foreground"
          onClick={onSeeAll}
          size="xs"
          variant="ghost"
        >
          Lihat Semua
          <ArrowRightIcon weight="bold" />
        </Button>
      </CardFooter>
    </Card>
  )
}
