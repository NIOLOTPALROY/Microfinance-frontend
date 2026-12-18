import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { CalendarClock, CirclePause, Plus, Search } from 'lucide-react'
import {
  ExpenseDialog,
  ExpenseField,
  ExpenseMetricCards,
  ExpenseNotice,
  ExpensePage,
  ExpenseStatus,
  ExpenseTable,
  type ExpenseTableRow,
} from '../components/ExpenseUI'
import { expensesApi, type RecurringExpenseInput } from '../services/expensesApi'
import type { ExpenseOptions, ExpensePaymentMethod, RecurringExpense } from '../types'
import { formatExpenseMoney } from '../utils/formatExpenseMoney'

const emptyDraft: RecurringExpenseInput = {
  title: '',
  vendor: '',
  categoryId: '',
  frequency: 'Monthly',
  amount: '',
  paymentMethod: 'Bank transfer',
  nextDueDate: '',
  locationType: 'Head Office',
  branchId: undefined,
}

const paymentMethods: ExpensePaymentMethod[] = ['Bank transfer', 'Cheque', 'Cash', 'UPI', 'Card']
const frequencies = ['Monthly', 'Quarterly', 'Half-yearly', 'Yearly'] as const

function isCanceled(error: unknown) {
  return error instanceof Error && error.name === 'CanceledError'
}

function localDate(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

export default function RecurringExpensesPage() {
  const [query, setQuery] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [draft, setDraft] = useState<RecurringExpenseInput>(emptyDraft)
  const [recurringExpenses, setRecurringExpenses] = useState<RecurringExpense[]>([])
  const [options, setOptions] = useState<ExpenseOptions>({ categories: [], branches: [] })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setError('')
    try {
      const [schedules, expenseOptions] = await Promise.all([
        expensesApi.listRecurringExpenses(signal),
        expensesApi.getOptions(signal),
      ])
      if (signal?.aborted) return
      setRecurringExpenses(schedules)
      setOptions(expenseOptions)
    } catch (loadError) {
      if (!isCanceled(loadError)) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load recurring expense schedules.')
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) void loadData(controller.signal)
    })
    return () => controller.abort()
  }, [loadData])

  const filteredExpenses = useMemo(() => recurringExpenses.filter(expense =>
    `${expense.title} ${expense.vendor} ${expense.categoryName} ${expense.branchName}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  ), [query, recurringExpenses])
  const activeRecurring = recurringExpenses.filter(expense => expense.status === 'Active')
  const monthlyRunRate = activeRecurring.reduce((sum, expense) => {
    const amount = Number(expense.amount)
    if (expense.frequency === 'Monthly') return sum + amount
    if (expense.frequency === 'Quarterly') return sum + amount / 3
    if (expense.frequency === 'Half-yearly') return sum + amount / 6
    return sum + amount / 12
  }, 0)

  const rows: ExpenseTableRow[] = filteredExpenses.map(expense => {
    const canGenerate = expense.status === 'Active' && expense.nextDueDate <= localDate(new Date())
    return {
      id: expense.id,
      title: <strong>{expense.title}</strong>,
      category: expense.categoryName,
      vendor: expense.vendor,
      location: expense.branchName,
      frequency: expense.frequency,
      amount: formatExpenseMoney(expense.amount),
      nextDueDate: expense.nextDueDate,
      status: <ExpenseStatus tone={expense.status === 'Active' ? 'green' : 'neutral'}>{expense.status}</ExpenseStatus>,
      action: <span className="expense-row-actions">
        <button type="button" className="expense-link-button" disabled={!canGenerate} title={canGenerate ? 'Create a Pending expense draft for review' : 'Draft can be generated when the active schedule is due'} onClick={() => void generateDraft(expense)}>
          Generate draft
        </button>
        <button type="button" className="expense-link-button" onClick={() => void toggleSchedule(expense)}>
          {expense.status === 'Active' ? 'Pause' : 'Resume'}
        </button>
      </span>,
    }
  })

  async function submitRecurring(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    setError('')
    try {
      const payload = {
        ...draft,
        ...(draft.locationType === 'Head Office' ? { branchId: undefined } : {}),
      }
      await expensesApi.createRecurringExpense(payload)
      setIsAdding(false)
      setDraft(emptyDraft)
      setSuccess('Recurring schedule saved.')
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save the recurring schedule.')
    } finally {
      setIsSaving(false)
    }
  }

  async function generateDraft(expense: RecurringExpense) {
    setError('')
    try {
      const created = await expensesApi.generateRecurringDraft(expense.id)
      setSuccess(`${created.id} created as a Pending draft for review.`)
      await loadData()
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : 'Unable to generate a draft.')
    }
  }

  async function toggleSchedule(expense: RecurringExpense) {
    setError('')
    try {
      await expensesApi.updateRecurringExpense(expense.id, expense.status === 'Active' ? 'Paused' : 'Active')
      setSuccess(`Schedule ${expense.status === 'Active' ? 'paused' : 'resumed'}.`)
      await loadData()
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Unable to update the schedule.')
    }
  }

  const activeCategories = options.categories.filter(category => category.status === 'Active')
  const selectedBranchName = options.branches.find(branch => branch.id === draft.branchId)?.name ?? ''

  return (
    <ExpensePage
      title="Recurring Expenses"
      description="Manage recurring schedules. A due schedule can generate a Pending draft, never an automatic payment."
      actions={<button type="button" className="expense-button" onClick={() => {
        setError('')
        setDraft(emptyDraft)
        setIsAdding(true)
      }}><Plus size={16} /> Add recurring expense</button>}
    >
      {error && <ExpenseNotice tone="warning">{error} <button type="button" onClick={() => void loadData()}>Retry</button></ExpenseNotice>}
      {success && <ExpenseNotice>{success}</ExpenseNotice>}
      <ExpenseMetricCards metrics={[
        { label: 'Recurring templates', value: String(recurringExpenses.length), detail: 'Persisted schedules', icon: CalendarClock },
        { label: 'Active templates', value: String(activeRecurring.length), detail: 'Schedules enabled', icon: CalendarClock, tone: 'green' },
        { label: 'Monthly run-rate estimate', value: formatExpenseMoney(monthlyRunRate), detail: 'Based on active schedule frequency', icon: CirclePause, tone: 'violet' },
      ]} />
      <section className="expense-toolbar" aria-label="Recurring expense filters">
        <label className="expense-search"><Search size={16} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search recurring expense, vendor or category" aria-label="Search recurring expenses" /></label>
        <span className="expense-result-count">{isLoading ? 'Loading…' : `${filteredExpenses.length} schedules`}</span>
      </section>
      <ExpenseTable
        columns={[
          { key: 'title', label: 'Recurring expense' },
          { key: 'category', label: 'Category' },
          { key: 'vendor', label: 'Vendor' },
          { key: 'location', label: 'Branch / Head Office' },
          { key: 'frequency', label: 'Frequency' },
          { key: 'amount', label: 'Amount' },
          { key: 'nextDueDate', label: 'Next due date' },
          { key: 'status', label: 'Status' },
          { key: 'action', label: 'Draft / schedule' },
        ]}
        rows={rows}
        emptyMessage="No recurring schedules match your search."
      />
      <ExpenseDialog
        open={isAdding}
        title="Add recurring expense"
        description="Schedules create a Pending draft only after the due date and require approval before payment."
        onClose={() => setIsAdding(false)}
        onSubmit={submitRecurring}
        submitLabel="Save schedule"
        isSubmitting={isSaving}
        error={error}
      >
        <ExpenseField label="Expense title" value={draft.title} onChange={value => setDraft(current => ({ ...current, title: value }))} required />
        <ExpenseField label="Vendor" value={draft.vendor} onChange={value => setDraft(current => ({ ...current, vendor: value }))} required />
        <ExpenseField
          label="Category"
          value={activeCategories.find(category => category.id === draft.categoryId)?.name ?? ''}
          onChange={value => setDraft(current => ({ ...current, categoryId: activeCategories.find(category => category.name === value)?.id ?? '' }))}
          options={activeCategories.map(category => category.name)}
          required
        />
        <ExpenseField label="Frequency" value={draft.frequency} onChange={value => setDraft(current => ({ ...current, frequency: value as RecurringExpenseInput['frequency'] }))} options={[...frequencies]} required />
        <ExpenseField label="Recurring amount (INR)" type="number" min="0.01" value={draft.amount} onChange={value => setDraft(current => ({ ...current, amount: value }))} required />
        <ExpenseField label="Payment method" value={draft.paymentMethod} onChange={value => setDraft(current => ({ ...current, paymentMethod: value as ExpensePaymentMethod }))} options={paymentMethods} required />
        <ExpenseField label="Next due date" type="date" value={draft.nextDueDate} onChange={value => setDraft(current => ({ ...current, nextDueDate: value }))} required />
        <ExpenseField label="Allocation type" value={draft.locationType} onChange={value => setDraft(current => ({ ...current, locationType: value === 'Branch' ? 'Branch' : 'Head Office', branchId: undefined }))} options={['Head Office', 'Branch']} required />
        <ExpenseField label="Branch" value={selectedBranchName} onChange={value => setDraft(current => ({ ...current, branchId: options.branches.find(branch => branch.name === value)?.id }))} options={options.branches.map(branch => branch.name)} disabled={draft.locationType !== 'Branch'} required={draft.locationType === 'Branch'} />
      </ExpenseDialog>
    </ExpensePage>
  )
}
