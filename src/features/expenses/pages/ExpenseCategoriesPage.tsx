import { useMemo, useState } from 'react'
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
import { demoExpenseBudgets, demoExpenseCategories } from '../data/demoExpenseData'
import type { ExpenseCategory } from '../types'
import { formatExpenseMoney } from '../utils/formatExpenseMoney'

type CategoryDraft = Omit<ExpenseCategory, 'id'> & { parentCategoryId: string }

const emptyDraft: CategoryDraft = {
  name: '',
  description: '',
  parentCategoryId: '',
  status: 'Active',
  monthlyBudget: '',
  annualBudget: '',
}

export default function ExpenseCategoriesPage() {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editingCategory, setEditingCategory] = useState<ExpenseCategory | null>(null)
  const [isAdding, setIsAdding] = useState(false)
  const [draft, setDraft] = useState<CategoryDraft>(emptyDraft)

  const categories = useMemo(() => demoExpenseCategories.filter(category =>
    category.name.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!statusFilter || category.status === statusFilter),
  ), [query, statusFilter])
  const annualBudgetTotal = demoExpenseCategories.reduce((sum, category) => sum + Number(category.annualBudget), 0)
  const activeCount = demoExpenseCategories.filter(category => category.status === 'Active').length

  const rows: ExpenseTableRow[] = categories.map(category => {
    const budget = demoExpenseBudgets.find(item => item.categoryId === category.id)
    const actual = Number(budget?.actualExpense ?? 0)
    const allocated = Number(category.monthlyBudget)
    const utilization = allocated ? (actual / allocated) * 100 : 0
    return {
      id: category.id,
      name: <strong>{category.name}</strong>,
      description: category.description,
      parent: '—',
      status: <ExpenseStatus tone={category.status === 'Active' ? 'green' : 'neutral'}>{category.status}</ExpenseStatus>,
      monthlyBudget: formatExpenseMoney(category.monthlyBudget),
      annualBudget: formatExpenseMoney(category.annualBudget),
      actual: formatExpenseMoney(actual),
      utilization: `${utilization.toFixed(1)}%`,
      actions: <span className="expense-row-actions">
        <button type="button" className="expense-link-button" onClick={() => editCategory(category)}><Pencil size={13} /> Edit preview</button>
        <button type="button" className="expense-link-button" disabled title="Deactivation requires backend authorization and audit logging">Deactivate</button>
      </span>,
    }
  })

  function closeDialog() {
    setIsAdding(false)
    setEditingCategory(null)
  }

  function editCategory(category: ExpenseCategory) {
    setEditingCategory(category)
    setDraft({
      name: category.name,
      description: category.description,
      parentCategoryId: category.parentCategoryId ?? '',
      status: category.status,
      monthlyBudget: category.monthlyBudget,
      annualBudget: category.annualBudget,
    })
  }

  return (
    <ExpensePage
      title="Expense Categories"
      description="Manage the categories and budget limits used to classify office and branch expenses."
      actions={<button type="button" className="expense-button" onClick={() => { setEditingCategory(null); setDraft(emptyDraft); setIsAdding(true) }}><Plus size={16} /> Add category</button>}
    >
      <ExpenseNotice tone="warning">Categories and budgets below are fictional defaults for UI preview. Add, edit and deactivate actions do not persist until the category API is connected.</ExpenseNotice>
      <ExpenseMetricCards metrics={[
        { label: 'Default categories', value: String(demoExpenseCategories.length), detail: 'Categories supplied for preview', icon: FolderTree },
        { label: 'Active categories', value: String(activeCount), detail: 'Demo status only', icon: FolderTree, tone: 'green' },
        { label: 'Annual budget total', value: formatExpenseMoney(annualBudgetTotal), detail: 'Illustrative category budgets', icon: Wallet, tone: 'violet' },
      ]} />
      <section className="expense-toolbar" aria-label="Expense category filters">
        <label className="expense-search"><Search size={16} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search category" aria-label="Search expense categories" /></label>
        <label className="expense-filter"><span>Status</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">All statuses</option><option>Active</option><option>Inactive</option></select></label>
        <span className="expense-result-count">{categories.length} categories</span>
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
        description="Category changes are only previewed here; they are not saved or activated."
        onClose={closeDialog}
      >
        <div className="expense-form-grid">
          <ExpenseField label="Category name" value={draft.name} onChange={value => setDraft(current => ({ ...current, name: value }))} required />
          <ExpenseField label="Category description" value={draft.description} onChange={value => setDraft(current => ({ ...current, description: value }))} multiline />
          <ExpenseField label="Parent category" value={demoExpenseCategories.find(category => category.id === draft.parentCategoryId)?.name ?? ''} onChange={value => setDraft(current => ({ ...current, parentCategoryId: demoExpenseCategories.find(category => category.name === value)?.id ?? '' }))} options={demoExpenseCategories.map(category => category.name)} />
          <ExpenseField label="Status" value={draft.status} onChange={value => setDraft(current => ({ ...current, status: value === 'Inactive' ? 'Inactive' : 'Active' }))} options={['Active', 'Inactive']} />
          <ExpenseField label="Monthly budget (INR)" type="number" min="0" value={draft.monthlyBudget} onChange={value => setDraft(current => ({ ...current, monthlyBudget: value }))} required />
          <ExpenseField label="Annual budget (INR)" type="number" min="0" value={draft.annualBudget} onChange={value => setDraft(current => ({ ...current, annualBudget: value }))} required />
        </div>
      </ExpenseDialog>
    </ExpensePage>
  )
}
