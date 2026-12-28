import type { ReactNode } from 'react'

export type LoanType = 'Personal' | 'Group'
export type SortOrder = 'asc' | 'desc'
export type ReportPageSize = 10 | 25 | 50

export type ReportFilters = {
  from: string
  to: string
  branchId: string
  employeeId: string
  loanType: LoanType | ''
  groupBy: 'daily' | 'monthly' | 'collector' | ''
  page: number
  limit: ReportPageSize
  sortBy: string
  sortOrder: SortOrder
  search: string
}

export type ReportFilterKey = keyof ReportFilters

export type ReportFilterOptions = {
  branches?: Array<{ id: string; name: string }>
  employees?: Array<{ id: string; name: string }>
}

export type ReportFilterConfig = Partial<Record<ReportFilterKey, boolean>>

export type ReportPagination = {
  page: number
  limit: number
  total: number
}

export type ReportSummaryValue = string | number
export type ReportSummary = Record<string, ReportSummaryValue>

export type ReportResponse<Row> = {
  summary: ReportSummary
  data: Row[]
  pagination: ReportPagination
}

export type ReportColumn<Row> = {
  key: string
  label: string
  getValue: (row: Row) => ReactNode
  getExportValue?: (row: Row) => string | number
  sortable?: boolean
}

export type ReportCategory = {
  id: string
  title: string
  description: string
  reports: ReportDefinition[]
}

export type ReportDefinition = {
  id: string
  name: string
  path: string
  endpoint: string
  description: string
  filters: ReportFilterConfig
}

export type ReportStatus = 'idle' | 'loading' | 'success' | 'error'

export type ReportDataState<Row> = {
  status: ReportStatus
  response: ReportResponse<Row> | null
  error: Error | null
}
