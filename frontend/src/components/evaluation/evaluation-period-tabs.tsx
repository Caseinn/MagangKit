import type { MonthlyReport } from '@/types/evaluation'

import { EvaluationReport } from '@/components/evaluation/evaluation-report'
import { PeriodTabsList } from '@/components/shared/period-tabs-list'
import { Tabs, TabsContent } from '@/components/ui/tabs'
import { chronologicalReports, latestReportStart } from '@/lib/monthly-report'

interface EvaluationPeriodTabsProps {
  reports: MonthlyReport[]
}

export function EvaluationPeriodTabs({ reports }: EvaluationPeriodTabsProps) {
  const chronological = chronologicalReports(reports)

  return (
    <Tabs className="flex flex-1 flex-col gap-0" defaultValue={latestReportStart(reports)}>
      <PeriodTabsList
        className="grid grid-cols-3 sm:grid-cols-6"
        items={chronological.map((report, index) => ({
          label: `Bulan ${index + 1}`,
          value: report.start_date,
        }))}
      />

      {chronological.map((report) => (
        <TabsContent
          className="flex flex-1 flex-col"
          key={report.start_date}
          value={report.start_date}
        >
          <EvaluationReport report={report} />
        </TabsContent>
      ))}
    </Tabs>
  )
}
