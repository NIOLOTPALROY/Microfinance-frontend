import { printSheet } from '@/printing/printSheet'
import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, Banknote, ClipboardList, Percent, Users, Wallet } from 'lucide-react'
import { ErrorState, ExportButtons, LoadingSkeleton, ReportFilters, ReportTable, SummaryCards } from '../components'
import type { ReportSummaryCard } from '../components/SummaryCards'
import { allReports } from '../constants/reportList'
import { collectorColumns, monthlyDisbursementColumns, reportTableColumns } from '../constants/tableColumns'
import { useReportData, useReportFilterOptions, useReportFilters } from '../hooks'
import { getReportData } from '../services'
import type { ReportColumn, ReportRow } from '../types'
import { exportToExcel, exportToPdf } from '../utils'
import { formatCurrency, formatDate } from '../utils'
import { formatCollectionAmount } from '../utils/formatCurrency'
import '../styles/reports.css'

type Props = {
  reportId: string
}

function summaryLabel(key: string) {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, letter => letter.toUpperCase())
}

function collectorCards(summary: Record<string, string | number>): ReportSummaryCard[] {
  return [
    { label: 'Total collected', value: formatCollectionAmount(Number(summary.amountCollected)), icon: Wallet, tone: 'green' },
    { label: 'Payments', value: summary.paymentCount, icon: ClipboardList },
    { label: 'Collectors', value: summary.collectorCount, icon: Users },
  ]
}

function summaryCards(summary: Record<string, string | number>, reportId: string): ReportSummaryCard[] {
  const profitLossLabels: Record<string, string> = {
    totalInvestment: 'Total investment',
    totalLoanAmountGiven: 'Loan amount given',
    interestIncome: 'Interest income',
    feeIncome: 'Processing fees',
    penaltyIncome: 'Penalties',
    operatingExpenses: 'Office expenses',
    netProfit: 'Profit / loss',
  }
  const profitLossDetails: Record<string, string> = {
    totalInvestment: 'Verified capital contributions; not inferred from loan disbursements.',
    totalLoanAmountGiven: 'Recorded personal-loan disbursements only.',
    interestIncome: 'Repayment records do not separate principal, interest, fees, or penalties.',
    netProfit: 'Not calculated when income components are not recorded.',
  }

  return Object.entries(summary).map(([key, value]) => {
    const lowerKey = key.toLowerCase()
    const currency = /amount|disbursed|outstanding|collected|target|achieved|income|fees|penalt|cash|profit|balance|expenses|investment|due/.test(lowerKey)
    const percent = /percent|efficiency|achievement/.test(lowerKey)
    const isProfitLoss = reportId === 'profit-loss'
    return {
      label: isProfitLoss ? profitLossLabels[key] ?? summaryLabel(key) : summaryLabel(key),
      value: currency && typeof value === 'number' ? formatCurrency(value) : percent ? `${value}%` : value,
      detail: isProfitLoss ? profitLossDetails[key] : undefined,
      icon: currency ? Wallet : percent ? Percent : lowerKey.includes('closed') || lowerKey.includes('approved') ? BadgeCheck : lowerKey.includes('overdue') ? Banknote : ClipboardList,
      tone: lowerKey.includes('overdue') || lowerKey.includes('rejected') || (key === 'netProfit' && typeof value === 'number' && value < 0)
        ? 'red'
        : percent || (key === 'netProfit' && typeof value === 'number' && value >= 0) ? 'green' : 'blue',
    }
  })
}

export default function ReportDetailPage({ reportId }: Props) {
  const [exportError, setExportError] = useState('')
  const [isExporting, setIsExporting] = useState(false)
  const report = allReports.find(item => item.id === reportId)
  const { filters, updateFilters } = useReportFilters()
  const filterOptions = useReportFilterOptions()
  const loadReport = useCallback((activeFilters: typeof filters, signal: AbortSignal) =>
    getReportData(reportId, activeFilters, signal), [reportId])
  const result = useReportData(filters, loadReport)

  if (!report) {
    return <main className="reports-page"><ErrorState message={`The report "${reportId}" is not configured.`} onRetry={() => window.location.reload()} /></main>
  }

  const reportDefinition = report
  const categoryPath = reportDefinition.path.slice(0, reportDefinition.path.lastIndexOf('/'))
  const isEfficiency = reportId === 'collection-efficiency'
  const byCollector = isEfficiency && filters.groupBy === 'collector'
  const title = byCollector ? `Collections by agent · ${formatDate(filters.from)} (IST)` : reportDefinition.name
  const filename = byCollector ? `collections-by-agent-${filters.from}` : reportDefinition.id
  let columns = (reportTableColumns[reportId as keyof typeof reportTableColumns] ?? []) as ReportColumn<ReportRow>[]
  if (byCollector) columns = collectorColumns
  if (reportId === 'loan-disbursement' && filters.groupBy === 'monthly') columns = monthlyDisbursementColumns
  const rows = result.response?.data ?? []

  async function fetchAllFilteredRows() {
    const controller = new AbortController()
    const firstPage = await getReportData(reportId, { ...filters, page: 1, limit: 50 }, controller.signal)
    const allRows = [...firstPage.data]
    const totalPages = Math.ceil(firstPage.pagination.total / firstPage.pagination.limit)
    for (let page = 2; page <= totalPages; page += 1) {
      const nextPage = await getReportData(reportId, { ...filters, page, limit: 50 }, controller.signal)
      allRows.push(...nextPage.data)
    }
    return allRows
  }

  async function handleExcelExport() {
    setExportError('')
    setIsExporting(true)
    try {
      const allRows = await fetchAllFilteredRows()
      exportToExcel(filename, columns, allRows)
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Unable to export report data.')
    } finally {
      setIsExporting(false)
    }
  }

  async function handlePdfExport() {
    setExportError('')
    setIsExporting(true)
    try {
      const allRows = await fetchAllFilteredRows()
      await exportToPdf(title, columns, allRows, filename)
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Unable to export report data.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <main className="reports-page">
      <Link className="reports-back-button" to={categoryPath}>
        <ArrowLeft size={15} aria-hidden="true" />
        Back to category
      </Link>
      <header className="reports-page-header reports-page-header--detail">
        <div className="reports-breadcrumb"><span>Reports</span><i>/</i><Link to={categoryPath}>{reportDefinition.categoryTitle}</Link><i>/</i><strong aria-current="page">{reportDefinition.name}</strong></div>
        <p>REPORTS · {reportDefinition.categoryTitle.toUpperCase()}</p>
        <h1>{title}</h1>
        <span>{byCollector ? 'Personal and group loan payments received on this date, grouped by the person who recorded each payment.' : reportDefinition.description}</span>
      </header>
      <div className="reports-demo-notice" role="note">Report data is loaded from persisted server records. Metrics without a recorded source are shown as “Not recorded”.</div>
      <ReportFilters showToday={isEfficiency} filters={filters} config={reportDefinition.filters} options={filterOptions.options ?? undefined} onChange={updateFilters} />
      {filterOptions.error && <div className="reports-inline-error" role="alert">
        {filterOptions.error.message} <button type="button" onClick={filterOptions.retry}>Retry loading filters</button>
      </div>}
      {exportError && <div className="reports-inline-error" role="alert">{exportError}</div>}
      <div className="reports-actions-row">
        <span>{result.response ? `${result.response.pagination.total} report rows` : 'Report results'}</span>
        <ExportButtons
          disabled={result.status !== 'success' || rows.length === 0 || isExporting}
          onExportExcel={handleExcelExport}
          onExportPdf={handlePdfExport}
          onPrint={() => void printSheet({
            title,
            reference: filename,
            content: '.reports-page',
          })}
        />
      </div>
      {result.status === 'loading' && <LoadingSkeleton />}
      {result.status === 'error' && <ErrorState message={result.error?.message ?? 'An unexpected error occurred.'} onRetry={result.reload} />}
      {result.status === 'success' && result.response && <>
        <SummaryCards cards={byCollector ? collectorCards(result.response.summary) : summaryCards(result.response.summary, reportId)} />
        <ReportTable
          columns={columns}
          rows={rows}
          getRowKey={(row, index) => String(row.id ?? `${reportDefinition.id}-${index}`)}
          page={result.response.pagination.page}
          limit={filters.limit}
          total={result.response.pagination.total}
          sortBy={filters.sortBy}
          sortOrder={filters.sortOrder}
          onPageChange={page => updateFilters({ page })}
          onLimitChange={limit => updateFilters({ limit, page: 1 })}
          onSortChange={(sortBy, sortOrder) => updateFilters({ sortBy, sortOrder, page: 1 })}
          emptyTitle={byCollector ? "No collections for this date and filters" : "No report rows match these filters"}
          emptyDescription="Adjust the search or filters to see persisted records."
        />
      </>}
    </main>
  )
}
