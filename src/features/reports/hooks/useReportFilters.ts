import { useCallback, useEffect, useState } from 'react'
import type { ReportFilters, ReportPageSize } from '../types/report'

export const defaultReportFilters: ReportFilters = {
  from: '',
  to: '',
  branchId: '',
  employeeId: '',
  loanType: '',
  groupBy: '',
  page: 1,
  limit: 10,
  sortBy: '',
  sortOrder: 'desc',
  search: '',
}

function readFiltersFromUrl(): ReportFilters {
  const params = new URLSearchParams(window.location.search)
  const page = Number(params.get('page'))
  const rawLimit = Number(params.get('limit'))
  const limit: ReportPageSize = rawLimit === 25 || rawLimit === 50 ? rawLimit : 10
  const rawLoanType = params.get('loanType')
  const rawGroupBy = params.get('groupBy')
  const rawSortOrder = params.get('sortOrder')

  return {
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
    branchId: params.get('branchId') ?? '',
    employeeId: params.get('employeeId') ?? '',
    loanType: rawLoanType === 'Personal' || rawLoanType === 'Group' ? rawLoanType : '',
    groupBy: rawGroupBy === 'daily' || rawGroupBy === 'monthly' || rawGroupBy === 'collector' ? rawGroupBy : '',
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit,
    sortBy: params.get('sortBy') ?? '',
    sortOrder: rawSortOrder === 'asc' ? 'asc' : 'desc',
    search: params.get('search') ?? '',
  }
}

function writeFiltersToUrl(filters: ReportFilters) {
  const url = new URL(window.location.href)
  const values: Record<keyof ReportFilters, string> = {
    from: filters.from,
    to: filters.to,
    branchId: filters.branchId,
    employeeId: filters.employeeId,
    loanType: filters.loanType,
    groupBy: filters.groupBy,
    page: String(filters.page),
    limit: String(filters.limit),
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    search: filters.search,
  }

  Object.entries(values).forEach(([key, value]) => {
    const isDefault = key === 'page' && value === '1'
      || key === 'limit' && value === '10'
      || key === 'sortOrder' && value === 'desc'
    if (!value || isDefault) url.searchParams.delete(key)
    else url.searchParams.set(key, value)
  })

  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
}

export default function useReportFilters() {
  const [filters, setFilters] = useState<ReportFilters>(readFiltersFromUrl)

  useEffect(() => {
    function handlePopState() {
      setFilters(readFiltersFromUrl())
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const updateFilters = useCallback((changes: Partial<ReportFilters>) => {
    const next = { ...filters, ...changes }
    writeFiltersToUrl(next)
    setFilters(next)
  }, [filters])

  const resetFilters = useCallback(() => {
    setFilters(defaultReportFilters)
    writeFiltersToUrl(defaultReportFilters)
  }, [])

  return { filters, updateFilters, resetFilters }
}
