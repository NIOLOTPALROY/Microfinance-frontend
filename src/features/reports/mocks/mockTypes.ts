import type { ReportRow, ReportSummary } from '../types'

export type MockReportDataset<Row extends ReportRow = ReportRow> = {
  summary: ReportSummary
  data: Row[]
}

export function createMockDataset<Row extends ReportRow>(summary: ReportSummary, data: Row[]): MockReportDataset<Row> {
  return { summary, data }
}
