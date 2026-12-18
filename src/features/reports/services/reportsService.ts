import type { ReportFilterOptions, ReportFilters, ReportResponse, ReportRow } from '../types'
import { fetchReportFilterOptionsFromApi, fetchReportFromApi } from './reportsApi'

export const USE_MOCK = false

export function getReportFilterOptions(signal: AbortSignal): Promise<ReportFilterOptions> {
  return fetchReportFilterOptionsFromApi(signal)
}

export function getReportData(reportId: string, filters: ReportFilters, signal: AbortSignal): Promise<ReportResponse<ReportRow>> {
  return fetchReportFromApi(reportId, filters, signal)
}
