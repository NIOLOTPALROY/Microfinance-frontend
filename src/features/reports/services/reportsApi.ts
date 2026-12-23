import apiClient from '../../../services/apiClient'
import { getReportById } from '../constants/reportList'
import type {
  ReportFilterOptions,
  ReportFilters,
  ReportResponse,
  ReportRow,
} from '../types'

function toApiParams(filters: ReportFilters) {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined),
  )
}

export async function fetchReportFromApi(reportId: string, filters: ReportFilters, signal: AbortSignal) {
  const report = getReportById(reportId)
  if (!report) throw new Error(`Unknown report: ${reportId}`)

  const response = await apiClient.get<ReportResponse<ReportRow>>(report.endpoint, {
    params: toApiParams(filters),
    signal,
  })
  return response.data
}

export async function fetchReportFilterOptionsFromApi(signal: AbortSignal) {
  const response = await apiClient.get<ReportFilterOptions>('/reports/filter-options', { signal })
  return response.data
}
