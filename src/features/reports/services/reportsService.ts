import { demoReportFilterOptions } from '../mocks'
import type { ReportFilterOptions, ReportFilters, ReportResponse, ReportRow } from '../types'
import { fetchMockReport } from './mockReportsService'
import { fetchReportFilterOptionsFromApi, fetchReportFromApi } from './reportsApi'

export const USE_MOCK = true

export function getReportFilterOptions(signal: AbortSignal): Promise<ReportFilterOptions> {
  return USE_MOCK
    ? Promise.resolve(demoReportFilterOptions)
    : fetchReportFilterOptionsFromApi(signal)
}

export function getReportData(reportId: string, filters: ReportFilters, signal: AbortSignal): Promise<ReportResponse<ReportRow>> {
  return USE_MOCK
    ? fetchMockReport(reportId, filters, signal)
    : fetchReportFromApi(reportId, filters, signal)
}
