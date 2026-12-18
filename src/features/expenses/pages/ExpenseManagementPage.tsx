import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Banknote, CalendarDays, Eye, FileImage, Pencil, Plus, Search, Wallet } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import ExpenseEditorForm from '../components/ExpenseEditorForm'
import {
  ExpenseDialog,
  ExpenseErrorState,
  ExpenseField,
  ExpenseMetricCards,
  ExpensePage,
  ExpenseStatus,
  ExpenseTable,
  type ExpenseTableRow,
} from '../components/ExpenseUI'
import { expensesApi } from '../services/expensesApi'
import type {
  ExpenseApprovalStatus,
  ExpenseFormValues,
  ExpenseOptions,
  ExpensePayment,
  ExpensePaymentMethod,
  ExpensePaymentStatus,
  ExpenseRecord,
} from '../types'
import { formatExpenseMoney } from '../utils/formatExpenseMoney'

const pageSize = 10
const paymentMethods: ExpensePaymentMethod[] = ['Bank transfer', 'Cheque', 'Cash', 'UPI', 'Card']
const approvalStatuses: ExpenseApprovalStatus[] = ['Pending', 'Approved', 'Rejected', 'Returned for correction']
const paymentStatuses: ExpensePaymentStatus[] = ['Unpaid', 'Partially Paid', 'Paid', 'Needs review']
const dateRanges = ['Today', 'This Week', 'This Month', 'Last Month', 'Custom Range'] as const
type ExpenseManagementView = 'dashboard' | 'all' | 'add'
type DashboardRange = typeof dateRanges[number]

function localDate(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function rangeFor(preset: DashboardRange, customFrom: string, customTo: string) {
  const today = new Date()
  const todayString = localDate(today)
  if (preset === 'Today') return { from: todayString, to: todayString }
  if (preset === 'Custom Range') return { from: customFrom, to: customTo }
  if (preset === 'This Week') {
    const start = new Date(today)
    start.setDate(today.getDate() - ((today.getDay() + 6) % 7))
    return { from: localDate(start), to: todayString }
  }
  if (preset === 'Last Month') {
    const last = new Date(today.getFullYear(), today.getMonth(), 0)
    return {
      from: localDate(new Date(last.getFullYear(), last.getMonth(), 1)),
      to: localDate(last),
    }
  }
  return { from: localDate(new Date(today.getFullYear(), today.getMonth(), 1)), to: todayString }
}

function approvalTone(status: ExpenseApprovalStatus) {
  if (status === 'Approved') return 'green'
  if (status === 'Rejected') return 'red'
  if (status === 'Pending') return 'amber'
  return 'blue'
}

function displayDate(value: string) {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function isCanceled(error: unknown) {
  return error instanceof Error && error.name === 'CanceledError'
}

export default function ExpenseManagementPage({ view }: { view: ExpenseManagementView }) {
  const navigate = useNavigate()
  const [options, setOptions] = useState<ExpenseOptions>({ categories: [], branches: [] })
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([])
  const [total, setTotal] = useState(0)
  const [summary, setSummary] = useState<{ count: number; totalAmount: string }>({ count: 0, totalAmount: '0' })
  const [approvalSummary, setApprovalSummary] = useState({ pending: 0, approved: 0, returnedForCorrection: 0 })
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [branchFilter, setBranchFilter] = useState('')
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<ExpenseApprovalStatus | ''>('')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<ExpensePaymentStatus | ''>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [dashboardRange, setDashboardRange] = useState<DashboardRange>('This Month')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [page, setPage] = useState(1)
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null)
  const [viewingExpense, setViewingExpense] = useState<ExpenseRecord | null>(null)
  const [receiptLink, setReceiptLink] = useState<{ expenseId: string; url: string } | null>(null)
  const [paymentTarget, setPaymentTarget] = useState<ExpenseRecord | null>(null)
  const [paymentRecords, setPaymentRecords] = useState<ExpensePayment[]>([])
  const [paymentDraft, setPaymentDraft] = useState({
    amount: '',
    paymentMethod: 'Bank transfer' as ExpensePaymentMethod,
    paymentReference: '',
    paymentDate: localDate(new Date()),
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [toastMessage, setToastMessage] = useState('')

  const activeRange = rangeFor(dashboardRange, customFrom, customTo)
  const dateFilters = view === 'dashboard'
    ? activeRange
    : { from: fromDate, to: toDate }
  const filters = useMemo(() => ({
    search: query || undefined,
    categoryId: categoryFilter || undefined,
    branchId: branchFilter || undefined,
    paymentMethod: paymentMethodFilter || undefined,
    approvalStatus: statusFilter || undefined,
    paymentStatus: paymentStatusFilter || undefined,
    from: dateFilters.from || undefined,
    to: dateFilters.to || undefined,
    page,
    pageSize,
  }), [
    branchFilter,
    categoryFilter,
    dateFilters.from,
    dateFilters.to,
    page,
    paymentMethodFilter,
    paymentStatusFilter,
    query,
    statusFilter,
  ])

  const loadExpenses = useCallback(async (signal?: AbortSignal) => {
    setError('')
    try {
      const [result, summaryResult] = await Promise.all([
        expensesApi.listExpenses(filters, signal),
        expensesApi.getExpenseSummary(filters, signal),
      ])
      if (signal?.aborted) return
      setExpenses(result.data)
      setTotal(result.total)
      setSummary(summaryResult)
    } catch (loadError) {
      if (!isCanceled(loadError)) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load expenses from the server.')
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false)
    }
  }, [filters])

  useEffect(() => {
    const controller = new AbortController()
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) void loadExpenses(controller.signal)
    })
    return () => controller.abort()
  }, [loadExpenses])

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      expensesApi.getOptions(controller.signal),
      expensesApi.getApprovalSummary(controller.signal),
    ]).then(([nextOptions, nextApprovalSummary]) => {
      if (controller.signal.aborted) return
      setOptions(nextOptions)
      setApprovalSummary(nextApprovalSummary)
    }).catch(loadError => {
      if (!isCanceled(loadError)) setError(loadError instanceof Error ? loadError.message : 'Unable to load expense filters.')
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!paymentTarget) return
    const controller = new AbortController()
    expensesApi.listExpensePayments(paymentTarget.id, controller.signal)
      .then(setPaymentRecords)
      .catch(loadError => {
        if (!isCanceled(loadError)) setActionError(loadError instanceof Error ? loadError.message : 'Unable to load payments.')
      })
    return () => controller.abort()
  }, [paymentTarget])

  useEffect(() => {
    if (!toastMessage) return
    const timeout = window.setTimeout(() => setToastMessage(''), 4000)
    return () => window.clearTimeout(timeout)
  }, [toastMessage])

  function resetPage() {
    setPage(1)
  }

  async function saveExpense(values: ExpenseFormValues) {
    setIsSaving(true)
    setActionError('')
    try {
      const branch = options.branches.find(item => item.id === values.branchId)
      const input = {
        title: values.title.trim(),
        categoryId: values.categoryId,
        expenseDate: values.expenseDate,
        amount: values.amount,
        gstAmount: '0',
        vendor: values.vendor.trim(),
        invoiceNumber: '',
        locationType: values.branchId === 'head-office' ? 'Head Office' as const : 'Branch' as const,
        ...(values.branchId !== 'head-office' && branch ? { branchId: branch.id } : {}),
        paymentMethod: values.paymentMethod as ExpensePaymentMethod,
        paymentReference: '',
        paidAmount: '0',
        description: values.description.trim(),
        billFileName: values.billFileName || undefined,
        billFileKey: values.billFileKey || undefined,
        notes: '',
      }
      if (editingExpense) {
        await expensesApi.updateExpense(editingExpense.id, input)
        setEditingExpense(null)
      } else {
        await expensesApi.createExpense(input)
        if (view === 'add') navigate('/finance/expenses')
      }
      setToastMessage(`Expense ${editingExpense ? 'updated' : 'submitted'} for approval.`)
      await loadExpenses()
    } catch (saveError) {
      setActionError(saveError instanceof Error ? saveError.message : 'Unable to save the expense.')
    } finally {
      setIsSaving(false)
    }
  }

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!paymentTarget) return
    setIsSaving(true)
    setActionError('')
    try {
      await expensesApi.recordExpensePayment(paymentTarget.id, paymentDraft)
      setPaymentTarget(null)
      setToastMessage('Payment recorded.')
      await loadExpenses()
    } catch (paymentError) {
      setActionError(paymentError instanceof Error ? paymentError.message : 'Unable to record the payment.')
    } finally {
      setIsSaving(false)
    }
  }

  async function openReceipt(expense: ExpenseRecord) {
    setActionError('')
    try {
      const { url } = await expensesApi.getReceipt(expense.id)
      setReceiptLink({ expenseId: expense.id, url })
    } catch (receiptError) {
      setActionError(receiptError instanceof Error ? receiptError.message : 'Unable to open the receipt.')
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const categories = options.categories.filter(category => category.status === 'Active')
  const rows: ExpenseTableRow[] = expenses.map(expense => ({
    id: expense.id,
    date: displayDate(expense.expenseDate),
    title: <strong>{expense.title}</strong>,
    category: expense.categoryName,
    branch: expense.branchName,
    amount: formatExpenseMoney(Number(expense.amount) + Number(expense.gstAmount)),
    paymentMethod: expense.paymentMethod ?? '—',
    status: <ExpenseStatus tone={approvalTone(expense.approvalStatus)}>{expense.approvalStatus}</ExpenseStatus>,
    actions: <span className="expense-row-actions">
      <button type="button" className="expense-link-button" onClick={() => setViewingExpense(expense)}><Eye size={16} /> View</button>
      {expense.billFileKey && <button type="button" className="expense-link-button" onClick={() => {
        setViewingExpense(expense)
        setReceiptLink(null)
        void openReceipt(expense)
      }}><FileImage size={16} /> Receipt</button>}
      {expense.approvalStatus === 'Returned for correction' && <button type="button" className="expense-link-button" onClick={() => setEditingExpense(expense)}><Pencil size={16} /> Correct</button>}
      {expense.approvalStatus === 'Approved' && Number(expense.paidAmount) < Number(expense.approvedAmount) && (
        <button type="button" className="expense-link-button" onClick={() => {
          setPaymentTarget(expense)
          setActionError('')
          setPaymentDraft({ amount: '', paymentMethod: 'Bank transfer', paymentReference: '', paymentDate: localDate(new Date()) })
        }}><Banknote size={15} /> Payment</button>
      )}
    </span>,
  }))

  const dateFiltersBar = view === 'dashboard' ? (
    <div className="expense-dashboard-date-actions">
      <label className="expense-date-filter">
        <CalendarDays size={18} aria-hidden="true" />
        <select aria-label="Dashboard date range" value={dashboardRange} onChange={event => {
          setDashboardRange(event.target.value as DashboardRange)
          resetPage()
        }}>
          {dateRanges.map(option => <option key={option}>{option}</option>)}
        </select>
      </label>
      {dashboardRange === 'Custom Range' && <>
        <label className="expense-date-filter"><span>From</span><input type="date" value={customFrom} onChange={event => { setCustomFrom(event.target.value); resetPage() }} /></label>
        <label className="expense-date-filter"><span>To</span><input type="date" value={customTo} onChange={event => { setCustomTo(event.target.value); resetPage() }} /></label>
      </>}
    </div>
  ) : null

  if (error && !expenses.length && !isLoading) {
    return <ExpensePage title={view === 'dashboard' ? 'Expenses' : 'All Expenses'} description="Review server-backed expense records.">
      <ExpenseErrorState message={error}><button type="button" className="expense-button" onClick={() => void loadExpenses()}>Retry</button></ExpenseErrorState>
    </ExpensePage>
  }

  return (
    <ExpensePage
      title={view === 'dashboard' ? 'Expenses' : view === 'all' ? 'All Expenses' : 'Add Expense'}
      description={view === 'dashboard'
        ? 'Manage expenses, approvals and payments using persisted records.'
        : view === 'all'
          ? 'Search and filter the expense register saved on the server.'
          : 'Submit an expense for review.'}
      actions={view === 'dashboard' ? dateFiltersBar : view === 'all'
        ? <button type="button" className="expense-button" onClick={() => navigate('/finance/add-expense')}><Plus size={16} /> Add Expense</button>
        : undefined}
    >
      {error && <p className="expense-field-error" role="alert">{error}</p>}
      {isLoading && <p role="status">Loading expenses…</p>}
      {view === 'dashboard' && <>
        <ExpenseMetricCards metrics={[
          { label: 'Expenses in range', value: formatExpenseMoney(summary.totalAmount), detail: `${summary.count} recorded expenses`, icon: CalendarDays },
          { label: 'Pending approval', value: String(approvalSummary.pending), detail: 'Awaiting administrator review', icon: Wallet, tone: 'amber' },
          { label: 'Approved', value: String(approvalSummary.approved), detail: 'Persisted approval decisions', icon: Banknote, tone: 'green' },
          { label: 'Returned for correction', value: String(approvalSummary.returnedForCorrection), detail: 'Submitted expenses needing changes', icon: Pencil, tone: 'violet' },
        ]} />
      </>}
      {view === 'add' && <ExpenseEditorForm
        title="Add Expense"
        categories={categories}
        branches={options.branches}
        onSave={saveExpense}
        isSaving={isSaving}
        error={actionError}
        onCancel={() => navigate('/finance/expenses')}
      />}
      {(view === 'dashboard' || view === 'all') && <>
        {view === 'all' && <ExpenseMetricCards metrics={[
          { label: 'Filtered expense total', value: formatExpenseMoney(summary.totalAmount), detail: `${summary.count} matching records`, icon: Wallet },
        ]} />}
        <section className="expense-toolbar" aria-label="Expense filters">
          <label className="expense-search"><Search size={18} aria-hidden="true" /><input value={query} onChange={event => { setQuery(event.target.value); resetPage() }} placeholder="Search expenses" aria-label="Search expenses" /></label>
          <label className="expense-filter"><span>Category</span><select value={categoryFilter} onChange={event => { setCategoryFilter(event.target.value); resetPage() }}><option value="">All categories</option>{options.categories.map(category => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
          <label className="expense-filter"><span>Branch</span><select value={branchFilter} onChange={event => { setBranchFilter(event.target.value); resetPage() }}><option value="">All branches</option>{options.branches.map(branch => <option value={branch.id} key={branch.id}>{branch.name}</option>)}</select></label>
          {view === 'all' && <>
            <label className="expense-filter"><span>Payment method</span><select value={paymentMethodFilter} onChange={event => { setPaymentMethodFilter(event.target.value); resetPage() }}><option value="">All methods</option>{paymentMethods.map(method => <option key={method}>{method}</option>)}</select></label>
            <label className="expense-date-filter"><span>From</span><input type="date" value={fromDate} onChange={event => { setFromDate(event.target.value); resetPage() }} /></label>
            <label className="expense-date-filter"><span>To</span><input type="date" value={toDate} onChange={event => { setToDate(event.target.value); resetPage() }} /></label>
            <label className="expense-filter"><span>Payment status</span><select value={paymentStatusFilter} onChange={event => { setPaymentStatusFilter(event.target.value as ExpensePaymentStatus | ''); resetPage() }}><option value="">All payment states</option>{paymentStatuses.map(status => <option key={status}>{status}</option>)}</select></label>
          </>}
          <label className="expense-filter"><span>Approval status</span><select value={statusFilter} onChange={event => { setStatusFilter(event.target.value as ExpenseApprovalStatus | ''); resetPage() }}><option value="">All statuses</option>{approvalStatuses.map(status => <option key={status}>{status}</option>)}</select></label>
          <span className="expense-result-count">{total} expenses</span>
        </section>
        <ExpenseTable
          columns={[
            { key: 'date', label: 'Date' },
            { key: 'title', label: 'Expense title' },
            { key: 'category', label: 'Category' },
            { key: 'branch', label: 'Branch' },
            { key: 'amount', label: 'Amount' },
            { key: 'paymentMethod', label: 'Payment method' },
            { key: 'status', label: 'Approval status' },
            { key: 'actions', label: 'Actions' },
          ]}
          rows={rows}
          emptyMessage="No persisted expenses match these filters."
        />
        <div className="expense-pagination">
          <span>{total ? `${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, total)} of ${total}` : '0 expenses'}</span>
          <div>
            <button type="button" className="expense-button expense-button--secondary" disabled={page <= 1} onClick={() => setPage(current => current - 1)}>Previous</button>
            <span>Page {page} of {pageCount}</span>
            <button type="button" className="expense-button expense-button--secondary" disabled={page >= pageCount} onClick={() => setPage(current => current + 1)}>Next</button>
          </div>
        </div>
      </>}
      {editingExpense && (
        <ExpenseEditorForm
          initialExpense={editingExpense}
          categories={categories}
          branches={options.branches}
          onSave={saveExpense}
          isSaving={isSaving}
          error={actionError}
          onCancel={() => setEditingExpense(null)}
        />
      )}
      <ExpenseDialog
        open={viewingExpense !== null}
        title="Expense details"
        description="Persisted expense record."
        onClose={() => setViewingExpense(null)}
        error={actionError}
        footer={<>
          {viewingExpense?.billFileKey && receiptLink?.expenseId === viewingExpense.id && <a className="expense-button expense-button--secondary" href={receiptLink.url} target="_blank" rel="noreferrer">Open receipt</a>}
          <button type="button" className="expense-button expense-button--secondary" onClick={() => setViewingExpense(null)}>Close</button>
        </>}
      >
        {viewingExpense && <dl className="expense-details-grid">
          <div><dt>Expense ID</dt><dd>{viewingExpense.id}</dd></div>
          <div><dt>Expense title</dt><dd>{viewingExpense.title}</dd></div>
          <div><dt>Category</dt><dd>{viewingExpense.categoryName}</dd></div>
          <div><dt>Amount</dt><dd>{formatExpenseMoney(Number(viewingExpense.amount) + Number(viewingExpense.gstAmount))}</dd></div>
          <div><dt>Date</dt><dd>{displayDate(viewingExpense.expenseDate)}</dd></div>
          <div><dt>Payment status</dt><dd>{Number(viewingExpense.paidAmount) >= Number(viewingExpense.approvedAmount) ? 'Paid' : Number(viewingExpense.paidAmount) ? 'Partially Paid' : 'Unpaid'}</dd></div>
          <div><dt>Branch</dt><dd>{viewingExpense.branchName}</dd></div>
          <div><dt>Vendor</dt><dd>{viewingExpense.vendor || '—'}</dd></div>
          <div><dt>Created by</dt><dd>{viewingExpense.createdBy}</dd></div>
          <div><dt>Approval</dt><dd><ExpenseStatus tone={approvalTone(viewingExpense.approvalStatus)}>{viewingExpense.approvalStatus}</ExpenseStatus></dd></div>
          <div><dt>Receipt</dt><dd>{viewingExpense.billFileName ?? 'No receipt attached'}</dd></div>
          <div className="expense-detail-attachment"><dt>Description</dt><dd>{viewingExpense.description || 'No description supplied.'}</dd></div>
        </dl>}
      </ExpenseDialog>
      <ExpenseDialog
        open={paymentTarget !== null}
        title="Record expense payment"
        description={paymentTarget ? `${paymentTarget.id} · outstanding ${formatExpenseMoney(Number(paymentTarget.approvedAmount) - Number(paymentTarget.paidAmount))}` : ''}
        onClose={() => setPaymentTarget(null)}
        onSubmit={submitPayment}
        submitLabel="Record payment"
        isSubmitting={isSaving}
        error={actionError}
        footer={undefined}
      >
        <ExpenseField label="Payment amount (INR)" type="number" min="0.01" value={paymentDraft.amount} onChange={value => setPaymentDraft(current => ({ ...current, amount: value }))} required />
        <ExpenseField label="Payment method" value={paymentDraft.paymentMethod} onChange={value => setPaymentDraft(current => ({ ...current, paymentMethod: value as ExpensePaymentMethod }))} options={paymentMethods} required />
        <ExpenseField label="Transaction reference" value={paymentDraft.paymentReference} onChange={value => setPaymentDraft(current => ({ ...current, paymentReference: value }))} required />
        <ExpenseField label="Payment date" type="date" value={paymentDraft.paymentDate} onChange={value => setPaymentDraft(current => ({ ...current, paymentDate: value }))} required />
        {paymentRecords.length > 0 && <div><strong>Previous payments</strong>{paymentRecords.map(record => <p key={record.id}>{displayDate(record.paymentDate)} · {formatExpenseMoney(record.amount)} · {record.paymentReference}</p>)}</div>}
      </ExpenseDialog>
      {toastMessage && <div className="expense-toast" role="status"><span>{toastMessage}</span><button type="button" onClick={() => setToastMessage('')} aria-label="Dismiss notification">×</button></div>}
    </ExpensePage>
  )
}
