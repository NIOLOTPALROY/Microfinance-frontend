import { useRef, useState, type FormEvent } from 'react'
import { FileText, RotateCcw, Save, Trash2, X } from 'lucide-react'
import type { ExpenseCategory, ExpenseFormValues, ExpenseRecord } from '../types'
import { expensesApi } from '../services/expensesApi'
import { validateExpenseForm } from '../utils/expenseCalculations'
import { ExpenseField, ExpensePanel } from './ExpenseUI'

const paymentMethods = ['Bank transfer', 'Cheque', 'Cash', 'UPI', 'Card']

function emptyValues(): ExpenseFormValues {
  const now = new Date()
  return {
    title: '',
    categoryName: '',
    categoryId: '',
    expenseDate: new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10),
    amount: '',
    paymentMethod: '',
    branchId: '',
    vendor: '',
    description: '',
    billFileName: '',
    billFileDataUrl: '',
    billFileKey: '',
  }
}

function valuesFromExpense(expense?: ExpenseRecord): ExpenseFormValues {
  if (!expense) return emptyValues()
  return {
    title: expense.title,
    categoryName: expense.categoryName,
    categoryId: expense.categoryId,
    expenseDate: expense.expenseDate,
    amount: expense.amount,
    paymentMethod: expense.paymentMethod ?? '',
    branchId: expense.branchId ?? 'head-office',
    vendor: expense.vendor,
    description: expense.description ?? '',
    billFileName: expense.billFileName ?? '',
    billFileDataUrl: '',
    billFileKey: expense.billFileKey ?? '',
  }
}

export default function ExpenseEditorForm({
  initialExpense,
  onSave,
  onCancel,
  title = 'Add New Expense',
  categories,
  branches,
  isSaving = false,
  error = '',
}: {
  initialExpense?: ExpenseRecord
  onSave: (values: ExpenseFormValues) => Promise<void>
  onCancel?: () => void
  title?: string
  categories: ExpenseCategory[]
  branches: Array<{ id: string; name: string }>
  isSaving?: boolean
  error?: string
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [values, setValues] = useState(() => valuesFromExpense(initialExpense))
  const [errors, setErrors] = useState<string[]>([])
  const [attachmentError, setAttachmentError] = useState('')
  const [receiptFile, setReceiptFile] = useState<File | null>(null)

  function update<Key extends keyof ExpenseFormValues>(key: Key, value: ExpenseFormValues[Key]) {
    setValues(current => ({ ...current, [key]: value }))
    setErrors([])
  }

  function resetForm() {
    setValues(valuesFromExpense(initialExpense))
    setErrors([])
    setAttachmentError('')
    setReceiptFile(null)
    if (fileInput.current) fileInput.current.value = ''
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validationErrors = validateExpenseForm(values)
    setErrors(validationErrors)
    if (validationErrors.length) return

    try {
      const attachment = receiptFile ? await expensesApi.uploadReceipt(receiptFile) : null
      await onSave({
        ...values,
        ...(attachment ?? {}),
      })
      if (!initialExpense) resetForm()
    } catch (uploadError) {
      setAttachmentError(uploadError instanceof Error ? uploadError.message : 'Unable to upload the receipt.')
    }
  }

  const activeCategories = categories.filter(category => category.status === 'Active')
  const branchName = values.branchId === 'head-office'
    ? 'Head Office'
    : branches.find(branch => branch.id === values.branchId)?.name ?? ''

  return (
    <ExpensePanel
      title={initialExpense ? 'Edit Expense' : title}
      description="Submit an expense for review. Approval and payment are recorded separately."
      actions={onCancel && (
        <button type="button" className="expense-icon-button" onClick={onCancel} aria-label="Close expense form">
          <X size={19} />
        </button>
      )}
    >
      <form className="expense-form" onSubmit={submit} noValidate>
        <div className="expense-form-grid">
          <ExpenseField label="Expense title" value={values.title} onChange={value => update('title', value)} required />
          <ExpenseField
            label="Expense category"
            value={values.categoryName}
            onChange={value => {
              const category = activeCategories.find(item => item.name === value)
              setValues(current => ({ ...current, categoryName: value, categoryId: category?.id ?? '' }))
              setErrors([])
            }}
            options={activeCategories.map(category => category.name)}
            required
          />
          <ExpenseField label="Expense date" type="date" value={values.expenseDate} onChange={value => update('expenseDate', value)} required />
          <ExpenseField label="Amount (INR)" type="number" min="0.01" value={values.amount} onChange={value => update('amount', value)} required />
          <ExpenseField label="Payment method" value={values.paymentMethod} onChange={value => update('paymentMethod', value)} options={paymentMethods} required />
          <ExpenseField
            label="Branch / Head Office"
            value={branchName}
            onChange={value => update('branchId', value === 'Head Office' ? 'head-office' : branches.find(branch => branch.name === value)?.id ?? '')}
            options={['Head Office', ...branches.map(branch => branch.name)]}
            required
          />
          <ExpenseField label="Paid to / vendor name" value={values.vendor} onChange={value => update('vendor', value)} />
          <label className="expense-field expense-attachment-upload">
            <span>Bill / receipt attachment</span>
            <input
              ref={fileInput}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={event => {
                const file = event.target.files?.[0] ?? null
                setReceiptFile(file)
                setAttachmentError('')
                if (file) update('billFileName', file.name)
              }}
            />
            <small>Private upload · PDF, JPG, JPEG or PNG</small>
          </label>
          <ExpenseField label="Description / remarks" value={values.description} onChange={value => update('description', value)} multiline />
        </div>

        {attachmentError && <p className="expense-field-error" role="alert">{attachmentError}</p>}
        {values.billFileName && (
          <div className="expense-attachment-preview">
            <FileText size={26} aria-hidden="true" />
            <div><strong>{values.billFileName}</strong></div>
            {!initialExpense && <button type="button" className="expense-icon-button" onClick={() => {
              setReceiptFile(null)
              update('billFileName', '')
              if (fileInput.current) fileInput.current.value = ''
            }} aria-label="Remove attachment"><Trash2 size={17} /></button>}
          </div>
        )}

        {errors.length > 0 && <ul className="expense-validation-errors" role="alert">{errors.map(validationError => <li key={validationError}>{validationError}</li>)}</ul>}
        {error && <p className="expense-field-error" role="alert">{error}</p>}
        <div className="expense-form-actions">
          {onCancel && <button type="button" className="expense-button expense-button--secondary" onClick={onCancel}>Cancel</button>}
          <button type="button" className="expense-button expense-button--secondary" onClick={resetForm}><RotateCcw size={17} /> Reset</button>
          <button type="submit" className="expense-button" disabled={isSaving}>{isSaving ? 'Saving…' : <><Save size={17} /> Save Expense</>}</button>
        </div>
      </form>
    </ExpensePanel>
  )
}
