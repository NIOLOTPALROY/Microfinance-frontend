import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Download, FileSpreadsheet, FileText } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ExpenseField,
  ExpenseErrorState,
  ExpenseMetricCards,
  ExpenseNotice,
  ExpensePage,
  ExpensePanel,
  ExpenseTable,
  type ExpenseTableRow,
} from '../components/ExpenseUI'
import { expensesApi } from '../services/expensesApi'
import type { ExpenseOptions, ExpenseReportId, ExpenseReportResponse } from '../types'
import { formatExpenseMoney } from '../utils/formatExpenseMoney'

const reportDefinitions: Array<{ id: ExpenseReportId; title: string; description: string }> = [
  { id: 'monthly-expense', title: 'Monthly Expense Report', description: 'Monthly expense totals and payment status.' },
  { id: 'annual-expense', title: 'Annual Expense Report', description: 'Financial-year expense summary and trends.' },
  { id: 'category-expense', title: 'Category-wise Report', description: 'Approved expenses grouped by category.' },
  { id: 'branch-expense', title: 'Branch-wise Report', description: 'Head Office and branch expense allocations.' },
  { id: 'vendor-expense', title: 'Vendor-wise Report', description: 'Approved expenses grouped by vendor.' },
  { id: 'paid-outstanding', title: 'Paid vs Outstanding Report', description: 'Approved, paid and outstanding balances.' },
  { id: 'budget-utilization', title: 'Budget Utilization Report', description: 'Monthly category budgets and approved actuals.' },
]

function isCanceled(error: unknown) {
  return error instanceof Error && error.name === 'CanceledError'
}

function escapeCsv(value: string | number) {
  const text = String(value).replace(/[\r\n]+/g, ' ')
  const safeText = /^[=+\-@\t]/.test(text) ? `'${text}` : text
  return `"${safeText.replace(/"/g, '""')}"`
}

function downloadCsv(report: ExpenseReportResponse, title: string) {
  const rows = [
    report.columns.map(column => escapeCsv(column.label)).join(','),
    ...report.rows.map(row => report.columns.map(column => escapeCsv(row[column.key] ?? '')).join(',')),
  ]
  const blob = new Blob([`\uFEFF${rows.join('\r\n')}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export default function ExpenseReportsPage() {
  const navigate = useNavigate()
  const { reportId } = useParams<{ reportId: string }>()
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [branchId, setBranchId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [options, setOptions] = useState<ExpenseOptions>({ categories: [], branches: [] })
  const [reportResult, setReportResult] = useState<{ id: ExpenseReportId; data: ExpenseReportResponse } | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const reportAbortRef = useRef<AbortController | null>(null)
  const report = reportDefinitions.find(item => item.id === reportId)

  const loadOptions = useCallback(async (signal?: AbortSignal) => {
    try {
      const nextOptions = await expensesApi.getOptions(signal)
      if (!signal?.aborted) setOptions(nextOptions)
    } catch (optionsError) {
      if (!isCanceled(optionsError)) {
        setError(optionsError instanceof Error ? optionsError.message : 'Unable to load report filters.')
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) void loadOptions(controller.signal)
    })
    return () => controller.abort()
  }, [loadOptions])

  const runReport = useCallback(async (id: ExpenseReportId, filters: { from?: string; to?: string; branchId?: string; categoryId?: string }) => {
    reportAbortRef.current?.abort()
    const controller = new AbortController()
    reportAbortRef.current = controller
    setIsLoading(true)
    setError('')
    setReportResult(null)
    try {
      const data = await expensesApi.getExpenseReport(id, filters, controller.signal)
      if (!controller.signal.aborted) setReportResult({ id, data })
    } catch (reportError) {
      if (!isCanceled(reportError)) {
        setError(reportError instanceof Error ? reportError.message : 'Unable to run this report.')
      }
    } finally {
      if (!controller.signal.aborted) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!report) return
    void Promise.resolve().then(() => runReport(report.id, {}))
  }, [report, runReport])

  useEffect(() => () => reportAbortRef.current?.abort(), [])

  const reportData = report && reportResult?.id === report.id ? reportResult.data : null

  const tableRows: ExpenseTableRow[] = useMemo(() => (reportData?.rows ?? []).map((row, index) => ({
    id: String(row.id ?? row.expenseId ?? row.categoryId ?? index),
    ...Object.fromEntries((reportData?.columns ?? []).map(column => {
      const value = row[column.key] ?? '—'
      const isMoney = /amount|budget|paid|outstanding/i.test(column.key)
      const formatted = isMoney && value !== '—' ? formatExpenseMoney(value) : String(value)
      return [column.key, formatted]
    })),
  })), [reportData])

  if (reportId && !report) {
    return <ExpensePage title="Expense Reports" description="Choose a report from the catalog.">
      <ExpenseErrorState message="This report type is not available. Return to the catalog and choose a supported report.">
        <button type="button" className="expense-button expense-button--secondary" onClick={() => navigate('/finance/expense-reports')}><ArrowLeft size={15} /> Report catalog</button>
      </ExpenseErrorState>
    </ExpensePage>
  }

  if (!report) {
    return <ExpensePage title="Expense Reports" description="Run verified reports from persisted expense and budget data.">
      {error && <ExpenseNotice tone="warning">{error} <button type="button" onClick={() => void loadOptions()}>Retry</button></ExpenseNotice>}
      <div className="expense-report-catalog">
        {reportDefinitions.map(item => <button type="button" className="expense-report-card" key={item.id} onClick={() => navigate(`/finance/expense-reports/${item.id}`)}>
          <span className="expense-report-card__icon"><FileText size={18} /></span>
          <span className="expense-report-card__copy"><strong>{item.title}</strong><small>{item.description}</small></span>
          <ArrowRight size={17} className="expense-report-card__arrow" />
        </button>)}
      </div>
    </ExpensePage>
  }

  function submitFilters() {
    if (!report) return
    if (report.id !== 'budget-utilization' && fromDate && toDate && fromDate > toDate) {
      setError('From date must not be after to date.')
      return
    }
    void runReport(report.id, {
      ...(report.id !== 'budget-utilization' && fromDate ? { from: fromDate } : {}),
      ...(report.id !== 'budget-utilization' && toDate ? { to: toDate } : {}),
      ...(branchId ? { branchId } : {}),
      ...(categoryId ? { categoryId } : {}),
    })
  }

  const columns = reportData?.columns ?? []
  return <ExpensePage
    title={report.title}
    description={report.description}
    actions={<button type="button" className="expense-button expense-button--secondary" onClick={() => navigate('/finance/expense-reports')}><ArrowLeft size={15} /> All reports</button>}
  >
    {error && <ExpenseNotice tone="warning">{error}</ExpenseNotice>}
    {reportData && <ExpenseMetricCards metrics={[
      { label: 'Report rows', value: String(reportData.total), detail: 'Persisted results matching selected filters', icon: FileSpreadsheet },
    ]} />}
    <ExpensePanel title="Report filters" description={`Selected report: ${report.title}`}>
      <div className="expense-report-filters">
      {report.id !== 'budget-utilization' && <>
        <ExpenseField label="From date" type="date" value={fromDate} onChange={setFromDate} />
        <ExpenseField label="To date" type="date" value={toDate} onChange={setToDate} />
      </>}
        <ExpenseField label="Branch / Head Office" value={options.branches.find(branch => branch.id === branchId)?.name ?? ''} onChange={value => setBranchId(options.branches.find(branch => branch.name === value)?.id ?? '')} options={options.branches.map(branch => branch.name)} />
        <ExpenseField label="Expense category" value={options.categories.find(category => category.id === categoryId)?.name ?? ''} onChange={value => setCategoryId(options.categories.find(category => category.name === value)?.id ?? '')} options={options.categories.map(category => category.name)} />
        <div className="expense-report-filters__actions">
          <button type="button" className="expense-button" disabled={isLoading} onClick={submitFilters}>{isLoading ? 'Running…' : 'Run report'}</button>
        </div>
      </div>
    </ExpensePanel>
    <ExpensePanel
      title="Report results"
      actions={reportData && <button type="button" className="expense-button expense-button--secondary" onClick={() => downloadCsv(reportData, report.title)}><Download size={15} /> Export CSV</button>}
    >
      <ExpenseTable
        columns={columns}
        rows={tableRows}
        emptyMessage={isLoading ? 'Loading verified report results…' : 'No report rows match the selected filters.'}
      />
    </ExpensePanel>
  </ExpensePage>
}
