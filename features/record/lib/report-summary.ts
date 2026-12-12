import type { RecordYearReportResponse, RecordMonthReportResponse } from '../record-api'

export function reportSummary(
  report: RecordYearReportResponse | RecordMonthReportResponse | undefined,
) {
  if (!report) return
  const yearly = 'monthlyStats' in report
  const points = yearly ? report.monthlyStats : report.dailyStats
  const peak = points.reduce<{ label: string; seconds: number } | undefined>(
    (best, p) => (!best || p.seconds > best.seconds ? p : best),
    undefined,
  )
  const total = points.reduce((sum, p) => sum + p.seconds, 0)
  return {
    periodLabel: yearly ? report.yearLabel : report.monthLabel,
    totalHours: Number((total / 3600).toFixed(2)),
    activeCount: points.filter((p) => p.seconds > 0).length,
    peakSeconds: peak?.seconds ?? 0,
    peakLabel: yearly
      ? peak?.label
      : report.monthLabel.slice(5, 7) + '-' + peak?.label.padStart(2, '0'),
  }
}
