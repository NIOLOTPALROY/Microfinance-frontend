import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { FolderTree, Pencil, Plus, Search, Wallet } from 'lucide-react'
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
import { expensesApi, type ExpenseCategoryInput } from '../services/expensesApi'
import type { ExpenseCategory, ExpenseReportRow } from '../types'
import { formatExpenseMoney } from '../utils/formatExpenseMoney'

const emptyDraft: ExpenseCategoryInput = {
  name: '',
  description: '',
  parentCategoryId: '',
  monthlyBudget: '0',
  annualBudget: '0',
}

function isCanceled(error: unknown) {
  return error instanceof Error && error.name === 'CanceledError'
}

export default function ExpenseCategoriesPage() {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [budgetRows, setBudgetRows] = useState<ExpenseReportRow[]>([])
  const [editingCategory, setEditingCategory] = useState<ExpenseCategory | null>(null)
  const [isAdding, setIsAdding] = useState(false)
  const [draft, setDraft] = useState<ExpenseCategoryInput>(emptyDraft)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setError('')
    try {
      const [managedCategories, report] = await Promise.all([
        expensesApi.listManagedCategories(signal),
        expensesApi.getExpenseReport('budget-utilization', {}, signal),
      ])
      if (signal?.aborted) return
      setCategories(managedCategories)
      setBudgetRows(report.rows)
    } catch (loadError) {
      if (!isCanceled(loadError)) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load categories and budgets.')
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

  const filteredCategories = useMemo(() => categories.filter(category =>
    category.name.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!statusFilter || category.status === statusFilter),
  ), [categories, query, statusFilter])
  const annualBudgetTotal = categories.reduce((sum, category) => sum + Number(category.annualBudget), 0)
  const activeCount = categories.filter(category => category.status === 'Active').length
  const budgetByCategory = new Map(budgetRows.map(row => [String(row.categoryId), row]))

  const rows: ExpenseTableRow[] = filteredCategories.map(category => {
    const budget = budgetByCategory.get(category.id)
    const actual = Number(budget?.actualExpense ?? 0)
    const allocated = Number(category.monthlyBudget)
    const utilization = allocated > 0 ? (actual / allocated) * 100 : 0
    return {
      id: category.id,
      name: <strong>{category.name}</strong>,
      description: category.description,
      parent: categories.find(item => item.id === category.parentCategoryId)?.name ?? '—',
      status: <ExpenseStatus tone={category.status === 'Active' ? 'green' : 'neutral'}>{category.status}</ExpenseStatus>,
      monthlyBudget: formatExpenseMoney(category.monthlyBudget),
      annualBudget: formatExpenseMoney(category.annualBudget),
      actual: formatExpenseMoney(actual),
      utilization: `${utilization.toFixed(1)}%`,
      actions: <span className="expense-row-actions">
        <button type="button" className="expense-link-button" onClick={() => editCategory(category)}><Pencil size={13} /> Edit</button>
        <button type="button" className="expense-link-button" onClick={() => void toggleCategory(category)}>
          {category.status === 'Active' ? 'Deactivate' : 'Activate'}
        </button>
      </span>,
    }
  })

  function closeDialog() {
    setIsAdding(false)
    setEditingCategory(null)
    setDraft(emptyDraft)
    setError('')
  }

  function editCategory(category: ExpenseCategory) {
    setEditingCategory(category)
    setDraft({
      name: category.name,
      description: category.description,
      parentCategoryId: category.parentCategoryId ?? '',
      monthlyBudget: category.monthlyBudget,
      annualBudget: category.annualBudget,
    })
  }

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    setError('')
    try {
      const input = {
        ...draft,
        parentCategoryId: draft.parentCategoryId || (editingCategory ? '' : undefined),
      }
      if (editingCategory) {
        await expensesApi.updateCategory(editingCategory.id, input)
        setSuccess('Category updated.')
      } else {
        await expensesApi.createCategory(input)
        setSuccess('Category created.')
      }
      closeDialog()
      await loadData()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save the category.')
    } finally {
      setIsSaving(false)
    }
  }

  async function toggleCategory(category: ExpenseCategory) {
    setError('')
    try {
      await expensesApi.updateCategory(category.id, { isActive: category.status !== 'Active' })
      setSuccess(`Category ${category.status === 'Active' ? 'deactivated' : 'activated'}.`)
      await loadData()
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : 'Unable to update category status.')
    }
  }

  return (
    <ExpensePage
      title="Expense Categories"
      description="Manage persisted categories and monthly and annual budget limits."
      actions={<button type="button" className="expense-button" onClick={() => {
        setError('')
        setDraft(emptyDraft)
        setEditingCategory(null)
        setIsAdding(true)
      }}><Plus size={16} /> Add category</button>}
    >
      {error && <ExpenseNotice tone="warning">{error} <button type="button" onClick={() => void loadData()}>Retry</button></ExpenseNotice>}
      {success && <ExpenseNotice>{success}</ExpenseNotice>}
      <ExpenseMetricCards metrics={[
        { label: 'Categories', value: String(categories.length), detail: 'Persisted expense categories', icon: FolderTree },
        { label: 'Active categories', value: String(activeCount), detail: 'Available for expense submission', icon: FolderTree, tone: 'green' },
        { label: 'Annual budget total', value: formatExpenseMoney(annualBudgetTotal), detail: 'Configured category budgets', icon: Wallet, tone: 'violet' },
      ]} />
      <section className="expense-toolbar" aria-label="Expense category filters">
        <label className="expense-search"><Search size={16} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search category" aria-label="Search expense categories" /></label>
        <label className="expense-filter"><span>Status</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">All statuses</option><option>Active</option><option>Inactive</option></select></label>
        <span className="expense-result-count">{isLoading ? 'Loading…' : `${filteredCategories.length} categories`}</span>
      </section>
      <ExpenseTable
        columns={[
          { key: 'name', label: 'Category name' },
          { key: 'description', label: 'Description' },
          { key: 'parent', label: 'Parent category' },
          { key: 'status', label: 'Status' },
          { key: 'monthlyBudget', label: 'Monthly budget' },
          { key: 'annualBudget', label: 'Annual budget' },
          { key: 'actual', label: 'Actual this month' },
          { key: 'utilization', label: 'Utilization' },
          { key: 'actions', label: 'Actions' },
        ]}
        rows={rows}
        emptyMessage="No categories match these filters."
      />
      <ExpenseDialog
        open={isAdding || editingCategory !== null}
        title={editingCategory ? 'Edit expense category' : 'Add expense category'}
        description="Budget amounts are configured for the category and actuals come from approved expenses."
        onClose={closeDialog}
        onSubmit={submitCategory}
        submitLabel={editingCategory ? 'Save changes' : 'Create category'}
        isSubmitting={isSaving}
        error={error}
      >
        <ExpenseField label="Category name" value={draft.name} onChange={value => setDraft(current => ({ ...current, name: value }))} required />
        <ExpenseField label="Category description" value={draft.description} onChange={value => setDraft(current => ({ ...current, description: value }))} multiline />
        <ExpenseField
          label="Parent category"
          value={categories.find(category => category.id === draft.parentCategoryId)?.name ?? ''}
          onChange={value => setDraft(current => ({ ...current, parentCategoryId: categories.find(category => category.name === value)?.id ?? '' }))}
          options={categories.filter(category => category.id !== editingCategory?.id).map(category => category.name)}
        />
        <ExpenseField label="Monthly budget (INR)" type="number" min="0" value={draft.monthlyBudget} onChange={value => setDraft(current => ({ ...current, monthlyBudget: value }))} required />
        <ExpenseField label="Annual budget (INR)" type="number" min="0" value={draft.annualBudget} onChange={value => setDraft(current => ({ ...current, annualBudget: value }))} required />
      </ExpenseDialog>
    </ExpensePage>
  )
}
