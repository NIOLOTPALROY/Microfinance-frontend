import { useMemo, useState } from 'react'
import {
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  Banknote,
  Building2,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Download,
  Plus,
  Search,
  Wallet,
} from 'lucide-react'
import ExpenseEditorDialog from '../components/ExpenseEditorDialog'
import {
  ExpenseDialog,
  ExpenseMetricCards,
  ExpenseNotice,
  ExpensePage,
  ExpensePanel,
  ExpenseStatus,
  ExpenseTable,
  type ExpenseTableRow,
} from '../components/ExpenseUI'
import {
  demoBranches,
  demoExpenseBudgets,
  demoExpenseCategories,
  demoExpenses,
  demoMonthlyTrend,
} from '../data/demoExpenseData'
import type { ExpenseApprovalStatus, ExpenseRecord, ExpensePaymentStatus } from '../types'
import { calculateOutstandingExpense, getExpensePaymentStatus } from '../utils/expenseCalculations'
import { formatExpenseMoney } from '../utils/formatExpenseMoney'

const pageSize = 5

function approvalTone(status: ExpenseApprovalStatus) {
  if (status === 'Approved') return 'green'
  if (status === 'Rejected') return 'red'
  if (status === 'Pending') return 'amber'
  return 'blue'
}

function paymentTone(status: ExpensePaymentStatus) {
  if (status === 'Paid') return 'green'
  if (status === 'Partially Paid') return 'amber'
  if (status === 'Needs review') return 'red'
  return 'neutral'
}

function expenseTotal(expense: ExpenseRecord) {
  return Number(expense.amount) + Number(expense.gstAmount)
}

function summarizeMoney(records: ExpenseRecord[], select: (expense: ExpenseRecord) => number) {
  return records.reduce((sum, expense) => sum + select(expense), 0)
}

export default function ExpenseManagementPage() {
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [branchFilter, setBranchFilter] = useState('')
  const [approvalFilter, setApprovalFilter] = useState<ExpenseApprovalStatus | ''>('')
  const [paymentFilter, setPaymentFilter] = useState<ExpensePaymentStatus | ''>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [sortBy, setSortBy] = useState<keyof ExpenseRecord>('expenseDate')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const [isAdding, setIsAdding] = useState(false)
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | undefined>()
  const [viewingExpense, setViewingExpense] = useState<ExpenseRecord | null>(null)

  const monthExpenses = demoExpenses.filter(expense => expense.expenseDate.startsWith('2026-12'))
  const monthTotal = summarizeMoney(monthExpenses, expenseTotal)
  const paidTotal = summarizeMoney(monthExpenses, expense => Number(expense.paidAmount))
  const monthlyBudget = demoExpenseCategories.reduce((sum, category) => sum + Number(category.monthlyBudget), 0)
  const remainingBudget = monthlyBudget - monthTotal
  const outstandingValues = monthExpenses.map(calculateOutstandingExpense)
  const outstandingTotal = outstandingValues.some(value => value === null)
    ? null
    : outstandingValues.filter((value): value is number => value !== null).reduce((sum, value) => sum + value, 0)
  const pendingCount = monthExpenses.filter(expense => expense.approvalStatus === 'Pending').length
  const budgetUtilization = monthlyBudget ? (monthTotal / monthlyBudget) * 100 : 0

  const filteredExpenses = useMemo(() => {
    const searchTerm = query.trim().toLowerCase()
    return demoExpenses
      .filter(expense => {
        const searchFields = `${expense.id} ${expense.title} ${expense.categoryName} ${expense.branchName} ${expense.vendor} ${expense.createdBy}`.toLowerCase()
        if (searchTerm && !searchFields.includes(searchTerm)) return false
        if (categoryFilter && expense.categoryId !== categoryFilter) return false
        if (branchFilter && (expense.branchId ?? 'head-office') !== branchFilter) return false
        if (approvalFilter && expense.approvalStatus !== approvalFilter) return false
        if (paymentFilter && getExpensePaymentStatus(expense) !== paymentFilter) return false
        if (fromDate && expense.expenseDate < fromDate) return false
        if (toDate && expense.expenseDate > toDate) return false
        return true
      })
      .sort((left, right) => {
        const leftValue = sortBy === 'amount'
          ? expenseTotal(left)
          : sortBy === 'paidAmount'
            ? Number(left.paidAmount)
            : String(left[sortBy] ?? '')
        const rightValue = sortBy === 'amount'
          ? expenseTotal(right)
          : sortBy === 'paidAmount'
            ? Number(right.paidAmount)
            : String(right[sortBy] ?? '')
        const result = typeof leftValue === 'number' && typeof rightValue === 'number'
          ? leftValue - rightValue
          : String(leftValue).localeCompare(String(rightValue), undefined, { numeric: true, sensitivity: 'base' })
        return sortOrder === 'asc' ? result : -result
      })
  }, [approvalFilter, branchFilter, categoryFilter, fromDate, paymentFilter, query, sortBy, sortOrder, toDate])

  const totalPages = Math.max(1, Math.ceil(filteredExpenses.length / pageSize))
  const pageExpenses = filteredExpenses.slice((page - 1) * pageSize, page * pageSize)

  const expenseRows: ExpenseTableRow[] = pageExpenses.map(expense => {
    const paymentStatus = getExpensePaymentStatus(expense)
    const outstanding = calculateOutstandingExpense(expense)
    return {
      id: expense.id,
      expenseId: <strong>{expense.id}</strong>,
      title: <span className="expense-title-cell"><b>{expense.title}</b><small>{expense.invoiceNumber ?? 'No invoice number'}</small></span>,
      category: expense.categoryName,
      branch: expense.branchName,
      vendor: expense.vendor,
      date: expense.expenseDate,
      amount: formatExpenseMoney(expenseTotal(expense)),
      approvedAmount: formatExpenseMoney(Number(expense.approvedAmount)),
      paidAmount: formatExpenseMoney(Number(expense.paidAmount)),
      outstanding: outstanding === null ? <ExpenseStatus tone="red">Review required</ExpenseStatus> : formatExpenseMoney(outstanding),
      paymentMethod: expense.paymentMethod ?? '—',
      approvalStatus: <ExpenseStatus tone={approvalTone(expense.approvalStatus)}>{expense.approvalStatus}</ExpenseStatus>,
      paymentStatus: <ExpenseStatus tone={paymentTone(paymentStatus)}>{paymentStatus}</ExpenseStatus>,
      createdBy: expense.createdBy,
      actions: <span className="expense-row-actions">
        <button type="button" className="expense-link-button" onClick={() => setViewingExpense(expense)}>View</button>
        <button type="button" className="expense-link-button" onClick={() => { setEditingExpense(expense); setIsAdding(true) }}>Edit preview</button>
      </span>,
    }
  })

  const categoryTotals = useMemo(() => demoExpenseCategories
    .map(category => ({
      ...category,
      actual: demoExpenses.filter(expense => expense.categoryId === category.id).reduce((sum, expense) => sum + expenseTotal(expense), 0),
    }))
    .filter(category => category.actual > 0)
    .sort((left, right) => right.actual - left.actual), [])
  const highestCategories = categoryTotals.slice(0, 4)
  const recentRows: ExpenseTableRow[] = [...monthExpenses]
    .sort((left, right) => right.expenseDate.localeCompare(left.expenseDate))
    .slice(0, 4)
    .map(expense => ({
      id: expense.id,
      title: expense.title,
      category: expense.categoryName,
      branch: expense.branchName,
      amount: formatExpenseMoney(expenseTotal(expense)),
      status: <ExpenseStatus tone={approvalTone(expense.approvalStatus)}>{expense.approvalStatus}</ExpenseStatus>,
    }))
  const detailOutstanding = viewingExpense ? calculateOutstandingExpense(viewingExpense) : null

  function changePage(nextPage: number) {
    setPage(Math.min(totalPages, Math.max(1, nextPage)))
  }

  function changeSort(nextSort: keyof ExpenseRecord) {
    if (sortBy === nextSort) setSortOrder(current => current === 'asc' ? 'desc' : 'asc')
    else {
      setSortBy(nextSort)
      setSortOrder('desc')
    }
    setPage(1)
  }

  function closeExpenseEditor() {
    setIsAdding(false)
    setEditingExpense(undefined)
  }

  return (
    <ExpensePage
      title="Office Expenses"
      description="Track office and branch expenses, approvals, payments and budgets in one place."
      actions={<>
        <button type="button" className="expense-button expense-button--secondary" disabled title="Exports are enabled when the verified reporting API is connected"><Download size={15} /> Export · Awaiting data</button>
        <button type="button" className="expense-button" onClick={() => { setEditingExpense(undefined); setIsAdding(true) }}><Plus size={16} /> Add expense</button>
      </>}
    >
      <ExpenseNotice tone="warning">Amounts, approvals, budgets and trend figures below are fictional demo data for layout review. No payment or approval is simulated as an action.</ExpenseNotice>
      <ExpenseMetricCards metrics={[
        { label: 'Total expenses this month', value: formatExpenseMoney(monthTotal), detail: 'Recorded demo invoices including GST', icon: CalendarDays },
        { label: 'Paid expenses', value: formatExpenseMoney(paidTotal), detail: 'Actual paid amount in demo records', icon: CheckCircle2, tone: 'green' },
        { label: 'Pending approval', value: String(pendingCount), detail: 'Expense records awaiting review', icon: CircleAlert, tone: 'amber' },
        { label: 'Outstanding expenses', value: outstandingTotal === null ? 'Review required' : formatExpenseMoney(outstandingTotal), detail: 'Approved amount less paid amount', icon: Wallet, tone: 'red' },
        { label: 'Monthly budget', value: formatExpenseMoney(monthlyBudget), detail: 'Sum of illustrative category budgets', icon: Building2, tone: 'violet' },
        { label: 'Budget remaining', value: formatExpenseMoney(remainingBudget), detail: `${budgetUtilization.toFixed(1)}% used in the demo`, icon: Banknote, tone: 'green' },
      ]} />
      <div className="expense-dashboard-grid">
        <ExpensePanel title="Monthly expense trend" description="Illustrative six-month totals">
          <div className="expense-trend-chart" role="img" aria-label="Monthly expenses trend chart, demo data">
            {demoMonthlyTrend.map(item => {
              const height = Math.max(8, (item.amount / Math.max(...demoMonthlyTrend.map(month => month.amount))) * 100)
              return <div className="expense-trend-chart__column" key={item.month}><strong>{formatExpenseMoney(item.amount)}</strong><span style={{ height: `${height}%` }} /><small>{item.month}</small></div>
            })}
          </div>
        </ExpensePanel>
        <ExpensePanel title="Highest expense categories" description="Top categories by recorded demo invoice totals">
          <div className="expense-category-chart" role="img" aria-label="Category expense bar chart, demo data">
            {highestCategories.map((category, index) => {
              const width = Math.max(4, (category.actual / highestCategories[0].actual) * 100)
              return <div className="expense-category-chart__row" key={category.id}><div><span>{category.name}</span><b>{formatExpenseMoney(category.actual)}</b></div><i><span className={`expense-category-chart__bar expense-category-chart__bar--${index}`} style={{ width: `${width}%` }} /></i></div>
            })}
            {!highestCategories.length && <span className="expense-empty-copy">No category totals are available.</span>}
          </div>
        </ExpensePanel>
      </div>
      <div className="expense-dashboard-grid expense-dashboard-grid--lower">
        <ExpensePanel title="Recent expenses" description="Most recent demo entries">
          <ExpenseTable
            columns={[{ key: 'title', label: 'Expense' }, { key: 'category', label: 'Category' }, { key: 'branch', label: 'Location' }, { key: 'amount', label: 'Amount' }, { key: 'status', label: 'Approval' }]}
            rows={recentRows}
            emptyMessage="No recent expense records are available."
          />
        </ExpensePanel>
        <ExpensePanel title="Budget utilization" description="Monthly budgets compared with recorded invoices">
          <div className="expense-budget-list">
            {demoExpenseBudgets
              .filter(budget => Number(budget.actualExpense) > 0)
              .sort((left, right) => Number(right.actualExpense) / Number(right.allocatedBudget) - Number(left.actualExpense) / Number(left.allocatedBudget))
              .slice(0, 5)
              .map(budget => {
                const category = demoExpenseCategories.find(item => item.id === budget.categoryId)
                const utilization = Number(budget.allocatedBudget) ? (Number(budget.actualExpense) / Number(budget.allocatedBudget)) * 100 : 0
                return <div className="expense-budget-row" key={budget.categoryId}>
                  <div><span>{category?.name ?? 'Unknown category'}</span><b>{formatExpenseMoney(budget.actualExpense)} / {formatExpenseMoney(budget.allocatedBudget)}</b></div>
                  <i><span style={{ width: `${Math.min(utilization, 100)}%` }} /></i>
                  <small>{utilization.toFixed(1)}% used · {formatExpenseMoney(Number(budget.allocatedBudget) - Number(budget.actualExpense))} remaining</small>
                </div>
              })}
          </div>
        </ExpensePanel>
      </div>
      <ExpensePanel title="Expense register" description="Search, filter, sort and review expense records.">
        <div className="expense-toolbar">
          <label className="expense-search"><Search size={16} aria-hidden="true" /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder="Search ID, title, vendor or branch" aria-label="Search expenses" /></label>
          <label className="expense-filter"><span>Category</span><select value={categoryFilter} onChange={event => { setCategoryFilter(event.target.value); setPage(1) }}><option value="">All categories</option>{demoExpenseCategories.map(category => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
          <label className="expense-filter"><span>Location</span><select value={branchFilter} onChange={event => { setBranchFilter(event.target.value); setPage(1) }}><option value="">All locations</option>{demoBranches.map(branch => <option value={branch.id} key={branch.id}>{branch.name}</option>)}</select></label>
          <label className="expense-filter"><span>Approval</span><select value={approvalFilter} onChange={event => { setApprovalFilter(event.target.value as ExpenseApprovalStatus | ''); setPage(1) }}><option value="">All</option>{['Pending', 'Approved', 'Rejected', 'Returned for correction'].map(status => <option key={status}>{status}</option>)}</select></label>
          <label className="expense-filter"><span>Payment</span><select value={paymentFilter} onChange={event => { setPaymentFilter(event.target.value as ExpensePaymentStatus | ''); setPage(1) }}><option value="">All</option>{['Unpaid', 'Partially Paid', 'Paid', 'Needs review'].map(status => <option key={status}>{status}</option>)}</select></label>
          <label className="expense-date-filter"><span>From</span><input type="date" value={fromDate} onChange={event => { setFromDate(event.target.value); setPage(1) }} /></label>
          <label className="expense-date-filter"><span>To</span><input type="date" value={toDate} onChange={event => { setToDate(event.target.value); setPage(1) }} /></label>
          <label className="expense-filter"><span>Sort by</span><select value={sortBy} onChange={event => changeSort(event.target.value as keyof ExpenseRecord)}><option value="expenseDate">Expense date</option><option value="title">Title</option><option value="amount">Amount</option><option value="paidAmount">Paid amount</option><option value="vendor">Vendor</option></select></label>
          <button type="button" className="expense-sort-button" onClick={() => setSortOrder(current => current === 'asc' ? 'desc' : 'asc')} aria-label={`Sort ${sortOrder === 'asc' ? 'descending' : 'ascending'}`}>{sortOrder === 'asc' ? <ArrowUpWideNarrow size={16} /> : <ArrowDownWideNarrow size={16} />}{sortOrder}</button>
        </div>
        <ExpenseTable
          columns={[
            { key: 'expenseId', label: 'Expense ID' },
            { key: 'title', label: 'Expense title' },
            { key: 'category', label: 'Category' },
            { key: 'branch', label: 'Branch / Head Office' },
            { key: 'vendor', label: 'Vendor' },
            { key: 'date', label: 'Expense date' },
            { key: 'amount', label: 'Amount' },
            { key: 'approvedAmount', label: 'Approved amount' },
            { key: 'paidAmount', label: 'Paid amount' },
            { key: 'outstanding', label: 'Outstanding' },
            { key: 'paymentMethod', label: 'Payment method' },
            { key: 'approvalStatus', label: 'Approval status' },
            { key: 'paymentStatus', label: 'Payment status' },
            { key: 'createdBy', label: 'Created by' },
            { key: 'actions', label: 'Actions' },
          ]}
          rows={expenseRows}
          emptyMessage="Try another search or filter, or connect the expense API to load actual records."
        />
        <div className="expense-pagination">
          <span>{filteredExpenses.length ? `${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, filteredExpenses.length)} of ${filteredExpenses.length}` : '0 records'}</span>
          <div><button type="button" className="expense-button expense-button--secondary" disabled={page <= 1} onClick={() => changePage(page - 1)}>Previous</button><span>Page {page} of {totalPages}</span><button type="button" className="expense-button expense-button--secondary" disabled={page >= totalPages} onClick={() => changePage(page + 1)}>Next</button></div>
        </div>
      </ExpensePanel>
      {isAdding && <ExpenseEditorDialog key={editingExpense?.id ?? 'new-expense'} open initialExpense={editingExpense} onClose={closeExpenseEditor} />}
      <ExpenseDialog
        open={viewingExpense !== null}
        title="Expense details"
        description="Illustrative record details only. Approval and payment status are shown separately."
        onClose={() => setViewingExpense(null)}
        footer={<button type="button" className="expense-button expense-button--secondary" onClick={() => setViewingExpense(null)}>Close</button>}
      >
        {viewingExpense && <dl className="expense-details-grid">
          <div><dt>Expense ID</dt><dd>{viewingExpense.id}</dd></div>
          <div><dt>Title</dt><dd>{viewingExpense.title}</dd></div>
          <div><dt>Category</dt><dd>{viewingExpense.categoryName}</dd></div>
          <div><dt>Location</dt><dd>{viewingExpense.branchName}</dd></div>
          <div><dt>Vendor</dt><dd>{viewingExpense.vendor}</dd></div>
          <div><dt>Expense date</dt><dd>{viewingExpense.expenseDate}</dd></div>
          <div><dt>Amount</dt><dd>{formatExpenseMoney(viewingExpense.amount)}</dd></div>
          <div><dt>GST</dt><dd>{formatExpenseMoney(viewingExpense.gstAmount)}</dd></div>
          <div><dt>Approved amount</dt><dd>{formatExpenseMoney(viewingExpense.approvedAmount)}</dd></div>
          <div><dt>Paid amount</dt><dd>{formatExpenseMoney(viewingExpense.paidAmount)}</dd></div>
          <div><dt>Outstanding</dt><dd>{detailOutstanding === null ? 'Review required' : formatExpenseMoney(detailOutstanding)}</dd></div>
          <div><dt>Payment reference</dt><dd>{viewingExpense.paymentReference ?? 'Not provided'}</dd></div>
          <div><dt>Approval</dt><dd>{viewingExpense.approvalStatus}</dd></div>
          <div><dt>Created by</dt><dd>{viewingExpense.createdBy}</dd></div>
          <div><dt>Approver / date</dt><dd>{viewingExpense.approverName ? `${viewingExpense.approverName} · ${viewingExpense.approvalDate ?? 'Date not provided'}` : 'Not reviewed'}</dd></div>
          <div><dt>Bill attachment</dt><dd>{viewingExpense.billFileName ?? 'Not attached'}</dd></div>
          <div><dt>Description / notes</dt><dd>{viewingExpense.description ?? viewingExpense.notes ?? 'Not provided'}</dd></div>
        </dl>}
      </ExpenseDialog>
    </ExpensePage>
  )
}
