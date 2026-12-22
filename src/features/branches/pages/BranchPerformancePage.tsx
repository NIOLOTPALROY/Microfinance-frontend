import { useCallback, useState } from 'react'
import { ArrowLeft, Building2, ChartNoAxesCombined } from 'lucide-react'
import { ErrorState, LoadingSkeleton, ReportFilters, ReportTable, SummaryCards } from '../../reports/components'
import { defaultReportFilters, useReportData, useReportFilterOptions } from '../../reports/hooks'
import { reportTableColumns } from '../../reports/constants/tableColumns'
import { getReportData } from '../../reports/services'
import type { ReportColumn, ReportFilters as ReportFilterValues, ReportRow, SortOrder } from '../../reports/types'
import { formatCurrency } from '../../reports/utils'

type Props = {
  onNavigate: (page: string) => void
}

function summaryValue(summary: Record<string, string | number>, key: string, currency = false) {
  const value = summary[key]
  if (value === undefined) return 'Not recorded'
  return currency && typeof value === 'number' ? formatCurrency(value) : value
}

export default function BranchPerformancePage({ onNavigate }: Props) {
  const [filters, setFilters] = useState<ReportFilterValues>({
    ...defaultReportFilters,
    limit: 10,
    sortBy: 'branchName',
    sortOrder: 'asc',
  })
  const filterOptions = useReportFilterOptions()
  const loadReport = useCallback(
    (activeFilters: ReportFilterValues, signal: AbortSignal) =>
      getReportData('branch-performance', activeFilters, signal),
    [],
  )
  const result = useReportData(filters, loadReport)
  const response = result.response
  const rows = response?.data ?? []
  const columns = reportTableColumns['branch-performance'] as ReportColumn<ReportRow>[]

  function updateFilters(changes: Partial<ReportFilterValues>) {
    setFilters(current => ({ ...current, ...changes }))
  }

  return (
    <main className="branch-page branch-performance-page">
      <header className="branch-page__header">
        <div>
          <p>BRANCH MANAGEMENT</p>
          <h1>Branch performance</h1>
          <span>Compare live personal and group loan results across branches.</span>
        </div>
        <div className="branch-page__header-actions">
          <button className="branch-button" type="button" onClick={() => onNavigate('All branches')}>
            <ArrowLeft size={15} /> All branches
          </button>
          <span className="branch-page__tag"><ChartNoAxesCombined size={15} /> LIVE PERFORMANCE</span>
        </div>
      </header>

      <ReportFilters
        filters={filters}
        config={{ from: true, to: true, branchId: true }}
        options={filterOptions.options ?? undefined}
        onChange={updateFilters}
      />
      {filterOptions.error && (
        <div className="branch-alert branch-alert--error" role="alert">
          <Building2 size={16} />
          <span>{filterOptions.error.message}</span>
          <button type="button" onClick={filterOptions.retry}>Retry filters</button>
        </div>
      )}
      <p className="branch-performance-page__note">
        Disbursements, collections, and scheduled dues use the selected date range. Outstanding balances are current as of the date shown in the results.
      </p>

      {result.status === 'loading' && <LoadingSkeleton />}
      {result.status === 'error' && (
        <ErrorState message={result.error?.message ?? 'Could not load branch performance.'} onRetry={result.reload} />
      )}
      {result.status === 'success' && response && (
        <>
          <SummaryCards cards={[
            { label: 'Disbursed in range', value: summaryValue(response.summary, 'totalDisbursed', true) },
            { label: 'Loans disbursed', value: summaryValue(response.summary, 'loansDisbursed') },
            { label: 'Collected in range', value: summaryValue(response.summary, 'totalCollected', true) },
            { label: 'Scheduled dues', value: summaryValue(response.summary, 'totalDue', true) },
            { label: 'Outstanding now', value: summaryValue(response.summary, 'totalOutstanding', true) },
            { label: 'Collection efficiency', value: `${summaryValue(response.summary, 'collectionEfficiency')}%` },
            { label: 'Active accounts', value: summaryValue(response.summary, 'activeAccounts') },
            { label: 'Closed accounts', value: summaryValue(response.summary, 'closedAccounts') },
          ]} />
          <ReportTable
            columns={columns}
            rows={rows}
            getRowKey={(row, index) => String(row.id ?? `branch-performance-${index}`)}
            page={response.pagination.page}
            limit={filters.limit}
            total={response.pagination.total}
            sortBy={filters.sortBy}
            sortOrder={filters.sortOrder}
            onPageChange={page => updateFilters({ page })}
            onLimitChange={limit => updateFilters({ limit, page: 1 })}
            onSortChange={(sortBy, sortOrder: SortOrder) => updateFilters({ sortBy, sortOrder, page: 1 })}
            emptyTitle="No branch activity matches these filters"
            emptyDescription="Try another date range or branch. Results come from persisted loan records."
          />
        </>
      )}
    </main>
  )
}
