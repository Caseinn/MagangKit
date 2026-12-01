import type { CurriculumPeriod } from '@/types/curriculum'

import { CurriculumMaterials } from '@/components/curriculum/curriculum-materials'
import { PeriodReportHeader } from '@/components/shared/period-report-header'
import { PeriodTabsList } from '@/components/shared/period-tabs-list'
import { Tabs, TabsContent } from '@/components/ui/tabs'
import { reportStateTone } from '@/lib/monthly-report'

interface CurriculumPeriodTabsProps {
  defaultPeriodStart: string
  periods: CurriculumPeriod[]
}

export function CurriculumPeriodTabs({ defaultPeriodStart, periods }: CurriculumPeriodTabsProps) {
  return (
    <Tabs className="flex flex-1 flex-col gap-0" defaultValue={defaultPeriodStart}>
      <PeriodTabsList
        className="grid grid-cols-3 sm:grid-cols-6"
        items={periods.map((period) => ({
          label: `Bulan ${period.month_number ?? '\u2014'}`,
          value: period.start_date,
        }))}
      />

      {periods.map((period) => {
        const tone = reportStateTone(period.report_state)
        return (
          <TabsContent
            className="flex flex-1 flex-col"
            key={period.start_date}
            value={period.start_date}
          >
            <PeriodReportHeader
              badgeClassName={tone.className}
              badgeLabel={tone.label}
              endDate={period.end_date}
              startDate={period.start_date}
            />
            <CurriculumMaterials materials={period.materials} />
          </TabsContent>
        )
      })}
    </Tabs>
  )
}
