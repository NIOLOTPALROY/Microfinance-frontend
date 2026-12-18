import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileImage,
  Pencil,
  ReceiptText,
  Search,
  Wallet,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import ExpenseEditorForm from '../components/ExpenseEditorForm'
import {
  ExpenseDialog,
  ExpenseMetricCards,
  ExpensePage,
  ExpensePanel,
  ExpenseStatus,
  ExpenseTable,
  type ExpenseTableRow,
} from '../components/ExpenseUI'
import {
  demoBranches,
  expenseFormCategories,
} from '../data/demoExpenseData'
import type { ExpenseApprovalStatus, ExpenseFormValues, ExpenseRecord } from '../types'
import { formatExpenseMoney } from '../utils/formatExpenseMoney'

const pageSize = 6
const approvalStatuses: ExpenseApprovalStatus[] = ['Pending', 'Approved', 'Rejected', 'Returned for correction']
const rangeOptions = ['Today', 'This Week', 'This Month', 'Last Month', 'Custom Range'] as const
type ExpenseManagementView = 'dashboard' | 'all' | 'add'
type DashboardRange = typeof rangeOptions[number]

function localDate(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function getDateRange(preset: DashboardRange, customFrom: string, customTo: string) {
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
    const lastOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0)
    return {
      from: localDate(new Date(lastOfLastMonth.getFullYear(), lastOfLastMonth.getMonth(), 1)),
      to: localDate(lastOfLastMonth),
    }
  }

  return { from: localDate(new Date(today.getFullYear(), today.getMonth(), 1)), to: todayString }
}

function expenseTotal(expense: ExpenseRecord) {
  return Number(expense.amount) + Number(expense.gstAmount)
}

function approvalTone(status: ExpenseApprovalStatus) {
  if (status === 'Approved') return 'green'
  if (status === 'Rejected') return 'red'
  if (status === 'Pending') return 'amber'
  return 'blue'
}

function categoryIdFor(name: string) {
  return `demo-${name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-')}`
}

function displayDate(value: string) {
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function ExpenseManagementPage({
  view,
  expenses,
  onExpensesChange,
}: {
  view: ExpenseManagementView
  expenses: ExpenseRecord[]
  onExpensesChange: Dispatch<SetStateAction<ExpenseRecord[]>>
}) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [branchFilter, setBranchFilter] = useState('')
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<ExpenseApprovalStatus | ''>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [dashboardRange, setDashboardRange] = useState<DashboardRange>('This Month')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [page, setPage] = useState(1)
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null)
  const [viewingExpense, setViewingExpense] = useState<ExpenseRecord | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const categories = useMemo(() => [...new Set([
    ...expenseFormCategories,
    ...expenses.map(expense => expense.categoryName),
  ])], [expenses])
  const activeRange = getDateRange(dashboardRange, customFrom, customTo)
  const today = localDate(new Date())
  const monthPrefix = today.slice(0, 7)
  const currentMonthExpenses = expenses.filter(expense => expense.expenseDate.startsWith(monthPrefix))
  const thisMonthTotal = currentMonthExpenses.reduce((sum, expense) => sum + expenseTotal(expense), 0)
  const todayTotal = expenses
    .filter(expense => expense.expenseDate === today)
    .reduce((sum, expense) => sum + expenseTotal(expense), 0)
  const pendingCount = expenses.filter(expense => expense.approvalStatus === 'Pending').length

  const filteredExpenses = useMemo(() => {
    const searchTerm = query.trim().toLowerCase()
    return expenses
      .filter(expense => {
        const searchFields = `${expense.id} ${expense.title} ${expense.categoryName} ${expense.branchName} ${expense.vendor} ${expense.createdBy}`.toLowerCase()
        if (searchTerm && !searchFields.includes(searchTerm)) return false
        if (categoryFilter && expense.categoryName !== categoryFilter) return false
        if (branchFilter && (expense.branchId ?? 'head-office') !== branchFilter) return false
        if (paymentMethodFilter && (expense.paymentMethod ?? 'Other') !== paymentMethodFilter) return false
        if (statusFilter && expense.approvalStatus !== statusFilter) return false

        if (view === 'dashboard') {
          if (activeRange.from && expense.expenseDate < activeRange.from) return false
          if (activeRange.to && expense.expenseDate > activeRange.to) return false
        } else if (view === 'all') {
          if (fromDate && expense.expenseDate < fromDate) return false
          if (toDate && expense.expenseDate > toDate) return false
        }
        return true
      })
      .sort((left, right) => right.expenseDate.localeCompare(left.expenseDate))
  }, [
    activeRange.from,
    activeRange.to,
    branchFilter,
    categoryFilter,
    expenses,
    fromDate,
    paymentMethodFilter,
    query,
    statusFilter,
    toDate,
    view,
  ])

  const trendData = useMemo(() => {
    const totalsByDate = new Map<string, number>()
    filteredExpenses.forEach(expense => {
      totalsByDate.set(expense.expenseDate, (totalsByDate.get(expense.expenseDate) ?? 0) + expenseTotal(expense))
    })
    return [...totalsByDate.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([date, amount]) => ({
        date: displayDate(date),
        amount,
      }))
  }, [filteredExpenses])

  const categoryChartData = useMemo(() => {
    const totals = new Map<string, number>()
    filteredExpenses.forEach(expense => {
      totals.set(expense.categoryName, (totals.get(expense.categoryName) ?? 0) + expenseTotal(expense))
    })
    return [...totals.entries()]
      .map(([category, amount]) => ({ category, amount }))
      .sort((left, right) => right.amount - left.amount)
      .slice(0, 6)
  }, [filteredExpenses])

  const totalPages = Math.max(1, Math.ceil(filteredExpenses.length / pageSize))
  const pageExpenses = filteredExpenses.slice((page - 1) * pageSize, page * pageSize)
  const totalAllExpenses = expenses.reduce((sum, expense) => sum + expenseTotal(expense), 0)
  const detailExpense = viewingExpense

  useEffect(() => {
    if (!toastMessage) return
    const timeout = window.setTimeout(() => setToastMessage(null), 4200)
    return () => window.clearTimeout(timeout)
  }, [toastMessage])

  function resetPage() {
    setPage(1)
  }

  function saveExpense(values: ExpenseFormValues) {
    const branch = demoBranches.find(item => item.id === values.branchId) ?? demoBranches[0]
    const isEditing = editingExpense !== null
    const savedExpense: ExpenseRecord = {
      id: editingExpense?.id ?? `EXP-DEMO-${Date.now()}`,
      title: values.title.trim(),
      categoryId: categoryIdFor(values.categoryName),
      categoryName: values.categoryName,
      locationType: branch.type,
      branchId: branch.id === 'head-office' ? undefined : branch.id,
      branchName: branch.name,
      vendor: values.vendor.trim() || '—',
      expenseDate: values.expenseDate,
      amount: values.amount,
      gstAmount: '0',
      approvedAmount: '0',
      paidAmount: '0',
      paymentMethod: values.paymentMethod,
      approvalStatus: 'Pending',
      createdBy: editingExpense?.createdBy ?? 'Demo Finance User',
      description: values.description.trim() || undefined,
      billFileName: values.billFileName || undefined,
      billFileDataUrl: values.billFileDataUrl || undefined,
    }

    onExpensesChange(current => isEditing
      ? current.map(expense => expense.id === savedExpense.id ? savedExpense : expense)
      : [savedExpense, ...current])
    setEditingExpense(null)
    setToastMessage(`Demo expense ${isEditing ? 'updated' : 'added'} locally. It was not saved to the server.`)
    resetPage()
  }

  function editExpense(expense: ExpenseRecord) {
    setEditingExpense(expense)
    resetPage()
  }

  function cancelEdit() {
    setEditingExpense(null)
  }

  function expenseRows(records: ExpenseRecord[]): ExpenseTableRow[] {
    return records.map(expense => ({
      id: expense.id,
      date: displayDate(expense.expenseDate),
      title: <strong>{expense.title}</strong>,
      category: expense.categoryName,
      branch: expense.branchName,
      amount: formatExpenseMoney(expenseTotal(expense)),
      paymentMethod: expense.paymentMethod ?? '—',
      status: <ExpenseStatus tone={approvalTone(expense.approvalStatus)}>{expense.approvalStatus}</ExpenseStatus>,
      actions: <span className="expense-row-actions">
        <button type="button" className="expense-link-button" onClick={() => setViewingExpense(expense)}><Eye size={16} /> View</button>
        {expense.billFileName && <button type="button" className="expense-link-button" onClick={() => setViewingExpense(expense)}><FileImage size={16} /> Receipt</button>}
        <button type="button" className="expense-link-button" onClick={() => editExpense(expense)}><Pencil size={16} /> Edit</button>
      </span>,
    }))
  }

  const rows = expenseRows(pageExpenses)
  const detailAttachmentIsImage = detailExpense?.billFileDataUrl?.startsWith('data:image/') ?? false

  const expenseFilters = (
    <div className="expense-toolbar" aria-label="Expense filters">
      <label className="expense-search">
        <Search size={18} aria-hidden="true" />
        <input value={query} onChange={event => { setQuery(event.target.value); resetPage() }} placeholder="Search expenses" aria-label="Search expenses" />
      </label>
      <label className="expense-filter"><span>Category</span><select value={categoryFilter} onChange={event => { setCategoryFilter(event.target.value); resetPage() }}><option value="">All categories</option>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
      <label className="expense-filter"><span>Branch</span><select value={branchFilter} onChange={event => { setBranchFilter(event.target.value); resetPage() }}><option value="">All branches</option>{demoBranches.map(branch => <option value={branch.id} key={branch.id}>{branch.name}</option>)}</select></label>
      {view === 'all' && <>
        <label className="expense-filter"><span>Payment</span><select value={paymentMethodFilter} onChange={event => { setPaymentMethodFilter(event.target.value); resetPage() }}><option value="">All methods</option>{['Cash', 'UPI', 'Bank Transfer', 'Debit/Credit Card', 'Other'].map(method => <option key={method}>{method}</option>)}</select></label>
        <label className="expense-date-filter"><span>From</span><input type="date" value={fromDate} onChange={event => { setFromDate(event.target.value); resetPage() }} /></label>
        <label className="expense-date-filter"><span>To</span><input type="date" value={toDate} onChange={event => { setToDate(event.target.value); resetPage() }} /></label>
      </>}
      <label className="expense-filter"><span>Status</span><select value={statusFilter} onChange={event => { setStatusFilter(event.target.value as ExpenseApprovalStatus | ''); resetPage() }}><option value="">All statuses</option>{approvalStatuses.map(status => <option key={status}>{status}</option>)}</select></label>
      <span className="expense-result-count">{filteredExpenses.length} expenses</span>
    </div>
  )

  const table = (
    <>
      {expenseFilters}
      <ExpenseTable
        columns={[
          { key: 'date', label: 'Date' },
          { key: 'title', label: 'Expense title' },
          { key: 'category', label: 'Category' },
          { key: 'branch', label: 'Branch' },
          { key: 'amount', label: 'Amount' },
          { key: 'paymentMethod', label: 'Payment method' },
          { key: 'status', label: 'Status' },
          { key: 'actions', label: 'Actions' },
        ]}
        rows={rows}
        emptyMessage="No demo expenses match these filters."
      />
      <div className="expense-pagination">
        <span>{filteredExpenses.length ? `${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, filteredExpenses.length)} of ${filteredExpenses.length}` : '0 expenses'}</span>
        <div>
          <button type="button" className="expense-button expense-button--secondary" disabled={page <= 1} onClick={() => setPage(current => current - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" className="expense-button expense-button--secondary" disabled={page >= totalPages} onClick={() => setPage(current => current + 1)}>Next</button>
        </div>
      </div>
    </>
  )

  const pageTitle = view === 'dashboard' ? 'Expenses' : view === 'all' ? 'All Expenses' : 'Add Expense'
  const pageDescription = view === 'dashboard'
    ? 'Manage your company expenses.'
    : view === 'all'
      ? 'Search, filter, and review all expense records.'
      : 'Enter an expense for this frontend demo.'

  return (
    <ExpensePage
      title={pageTitle}
      description={pageDescription}
      actions={view === 'dashboard' ? (
        <div className="expense-dashboard-date-actions">
          <label className="expense-date-filter">
            <CalendarDays size={18} aria-hidden="true" />
            <select aria-label="Dashboard date range" value={dashboardRange} onChange={event => {
              setDashboardRange(event.target.value as DashboardRange)
              resetPage()
            }}>
              {rangeOptions.map(option => <option key={option}>{option}</option>)}
            </select>
          </label>
          {dashboardRange === 'Custom Range' && <>
            <label className="expense-date-filter"><span>From</span><input type="date" value={customFrom} onChange={event => { setCustomFrom(event.target.value); resetPage() }} /></label>
            <label className="expense-date-filter"><span>To</span><input type="date" value={customTo} onChange={event => { setCustomTo(event.target.value); resetPage() }} /></label>
          </>}
        </div>
      ) : view === 'all' ? (
        <button type="button" className="expense-button" onClick={() => navigate('/finance/add-expense')}>Add Expense</button>
      ) : undefined}
    >
      {view === 'dashboard' && <>
        <ExpenseMetricCards metrics={[
          { label: 'This Month Expenses', value: formatExpenseMoney(thisMonthTotal), detail: 'Current calendar month', icon: CalendarDays },
          { label: "Today's Expenses", value: formatExpenseMoney(todayTotal), detail: 'Recorded today', icon: Wallet, tone: 'green' },
          { label: 'Total Transactions', value: String(expenses.length), detail: 'Frontend demo records', icon: ReceiptText, tone: 'violet' },
          { label: 'Pending Approval', value: String(pendingCount), detail: 'Waiting for review', icon: ClipboardCheck, tone: 'amber' },
        ]} />
        <div className="expense-dashboard-charts">
          <ExpensePanel title="Expense Trend" description={`Daily spending · ${dashboardRange}`}>
            {trendData.length ? (
              <div className="expense-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="expenseTrendGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#176fc2" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#118f84" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#e8eef5" strokeDasharray="4 5" vertical={false} />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#687b91', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#687b91', fontSize: 12 }} tickFormatter={value => `₹${Number(value).toLocaleString('en-IN')}`} width={88} />
                    <Tooltip formatter={value => formatExpenseMoney(Number(value))} contentStyle={{ border: '1px solid #dce8f3', borderRadius: 10, boxShadow: '0 8px 24px rgb(22 46 77 / 12%)', fontSize: 13 }} />
                    <Area type="monotone" dataKey="amount" name="Expenses" stroke="#176fc2" strokeWidth={3} fill="url(#expenseTrendGradient)" activeDot={{ r: 5, fill: '#118f84', stroke: '#fff', strokeWidth: 2 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : <div className="expense-chart__empty">No expenses in this date range yet.</div>}
          </ExpensePanel>

          <ExpensePanel title="Spending by Category" description="Category totals for the selected date range.">
            {categoryChartData.length ? (
              <div className="expense-chart expense-chart--categories">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                    <CartesianGrid stroke="#e8eef5" strokeDasharray="4 5" horizontal={false} />
                    <XAxis type="number" hide />
                    <YAxis dataKey="category" type="category" axisLine={false} tickLine={false} tick={{ fill: '#526a83', fontSize: 12 }} width={150} />
                    <Tooltip formatter={value => formatExpenseMoney(Number(value))} contentStyle={{ border: '1px solid #dce8f3', borderRadius: 10, boxShadow: '0 8px 24px rgb(22 46 77 / 12%)', fontSize: 13 }} />
                    <Bar dataKey="amount" name="Expenses" fill="#176fc2" radius={[0, 7, 7, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <div className="expense-chart__empty">Category spending will appear when demo expenses match this range.</div>}
          </ExpensePanel>
        </div>
      </>}

      {view === 'add' && <ExpenseEditorForm title="Add Expense" onSave={saveExpense} onCancel={() => navigate('/finance/expenses')} />}

      {view === 'all' && <>
        <ExpenseMetricCards metrics={[
          { label: 'Total Expenses', value: formatExpenseMoney(totalAllExpenses), detail: `${expenses.length} local demo records`, icon: Wallet },
        ]} />
        {editingExpense && <ExpenseEditorForm key={editingExpense.id} initialExpense={editingExpense} onSave={saveExpense} onCancel={cancelEdit} />}
        <ExpensePanel title="Expense Records" description="Filter by date, category, branch, method, or approval status.">
          {table}
        </ExpensePanel>
      </>}

      {toastMessage && (
        <div className="expense-toast" role="status">
          <CheckCircle2 size={19} aria-hidden="true" />
          <span>{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage(null)} aria-label="Dismiss notification">×</button>
        </div>
      )}

      <ExpenseDialog
        open={detailExpense !== null}
        title="Expense details"
        description="Frontend demo record. This information has not been saved to the server."
        onClose={() => setViewingExpense(null)}
        footer={<button type="button" className="expense-button expense-button--secondary" onClick={() => setViewingExpense(null)}>Close</button>}
      >
        {detailExpense && <dl className="expense-details-grid">
          <div><dt>Expense ID</dt><dd>{detailExpense.id}</dd></div>
          <div><dt>Expense Title</dt><dd>{detailExpense.title}</dd></div>
          <div><dt>Category</dt><dd>{detailExpense.categoryName}</dd></div>
          <div><dt>Amount</dt><dd>{formatExpenseMoney(expenseTotal(detailExpense))}</dd></div>
          <div><dt>Expense Date</dt><dd>{displayDate(detailExpense.expenseDate)}</dd></div>
          <div><dt>Payment Method</dt><dd>{detailExpense.paymentMethod ?? '—'}</dd></div>
          <div><dt>Branch</dt><dd>{detailExpense.branchName}</dd></div>
          <div><dt>Vendor Name</dt><dd>{detailExpense.vendor || '—'}</dd></div>
          <div><dt>Created By</dt><dd>{detailExpense.createdBy}</dd></div>
          <div><dt>Approval Status</dt><dd>{detailExpense.approvalStatus}</dd></div>
          <div className="expense-detail-attachment">
            <dt>Description</dt><dd>{detailExpense.description || 'No description supplied.'}</dd>
          </div>
          <div className="expense-detail-attachment">
            <dt>Receipt Attachment</dt>
            <dd>
              {detailExpense.billFileName
                ? detailExpense.billFileDataUrl
                  ? <a href={detailExpense.billFileDataUrl} target="_blank" rel="noreferrer">{detailExpense.billFileName} · Preview</a>
                  : <span>{detailExpense.billFileName} · Demo filename only</span>
                : 'No receipt attached.'}
              {detailAttachmentIsImage && detailExpense.billFileDataUrl && <img className="expense-detail-image" src={detailExpense.billFileDataUrl} alt={`Receipt for ${detailExpense.title}`} />}
            </dd>
          </div>
        </dl>}
      </ExpenseDialog>
    </ExpensePage>
  )
}
