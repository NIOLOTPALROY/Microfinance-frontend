import { useRef, useState, type FormEvent } from 'react'
import { FileText, RotateCcw, Save, Trash2, X } from 'lucide-react'
import { demoBranches, expenseFormCategories, expensePaymentMethods } from '../data/demoExpenseData'
import type { ExpenseFormValues, ExpenseRecord } from '../types'
import { validateExpenseForm } from '../utils/expenseCalculations'
import { ExpenseField, ExpenseNotice, ExpensePanel } from './ExpenseUI'

function emptyValues(): ExpenseFormValues {
  const now = new Date()
  return {
    title: '',
    categoryName: '',
    expenseDate: new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10),
    amount: '',
    paymentMethod: '',
    branchId: '',
    vendor: '',
    description: '',
    billFileName: '',
    billFileDataUrl: '',
  }
}

function categoryForExpense(categoryName: string) {
  const equivalents: Record<string, string> = {
    Electricity: 'Electricity Bill',
    Internet: 'Internet & Telephone',
    Travel: 'Travel & Transport',
    Stationery: 'Office Supplies',
    'Office Equipment': 'Office Supplies',
    'Employee Expenses': 'Staff Expenses',
    'Legal & Professional': 'Legal & Compliance',
  }
  const category = equivalents[categoryName] ?? categoryName
  return expenseFormCategories.includes(category as (typeof expenseFormCategories)[number])
    ? category
    : 'Miscellaneous'
}

function valuesFromExpense(expense?: ExpenseRecord): ExpenseFormValues {
  if (!expense) return emptyValues()
  const paymentMethod = expensePaymentMethods.find(
    method => method.toLowerCase() === expense.paymentMethod?.toLowerCase(),
  ) ?? (expense.paymentMethod ? 'Other' : '')

  return {
    title: expense.title,
    categoryName: categoryForExpense(expense.categoryName),
    expenseDate: expense.expenseDate,
    amount: String(Number(expense.amount) + Number(expense.gstAmount)),
    paymentMethod,
    branchId: expense.branchId ?? 'head-office',
    vendor: expense.vendor,
    description: expense.description ?? '',
    billFileName: expense.billFileName ?? '',
    billFileDataUrl: expense.billFileDataUrl ?? '',
  }
}

export default function ExpenseEditorForm({
  initialExpense,
  onSave,
  onCancel,
  title = 'Add New Expense',
}: {
  initialExpense?: ExpenseRecord
  onSave: (values: ExpenseFormValues) => void
  onCancel?: () => void
  title?: string
}) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [values, setValues] = useState(() => valuesFromExpense(initialExpense))
  const [errors, setErrors] = useState<string[]>([])
  const [attachmentError, setAttachmentError] = useState('')

  function update<Key extends keyof ExpenseFormValues>(key: Key, value: ExpenseFormValues[Key]) {
    setValues(current => ({ ...current, [key]: value }))
    setErrors([])
  }

  function selectAttachment(file?: File) {
    if (!file) return
    const supported = /\.(pdf|jpe?g|png)$/i.test(file.name)
    if (!supported) {
      setAttachmentError('Choose a PDF, JPG, JPEG, or PNG file.')
      if (fileInput.current) fileInput.current.value = ''
      return
    }

    setAttachmentError('')
    const reader = new FileReader()
    reader.onload = () => {
      const attachmentDataUrl = reader.result
      if (typeof attachmentDataUrl === 'string') {
        setValues(current => ({
          ...current,
          billFileName: file.name,
          billFileDataUrl: attachmentDataUrl,
        }))
      } else {
        setAttachmentError('Could not preview this attachment. Please choose another file.')
      }
    }
    reader.onerror = () => setAttachmentError('Could not read this attachment. Please try again.')
    reader.readAsDataURL(file)
  }

  function resetForm() {
    setValues(valuesFromExpense(initialExpense))
    setErrors([])
    setAttachmentError('')
    if (fileInput.current) fileInput.current.value = ''
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validationErrors = validateExpenseForm(values)
    setErrors(validationErrors)
    if (validationErrors.length) return
    onSave(values)
    if (!initialExpense) resetForm()
  }

  const attachmentIsImage = values.billFileDataUrl.startsWith('data:image/')

  return (
    <ExpensePanel
      title={initialExpense ? 'Edit Expense' : title}
      description="Enter the expense details. This is a local demo preview and is not saved to the server."
      actions={onCancel && (
        <button type="button" className="expense-icon-button" onClick={onCancel} aria-label="Close expense form">
          <X size={19} />
        </button>
      )}
    >
      <form className="expense-form" onSubmit={submit} noValidate>
        <div className="expense-form-grid">
          <ExpenseField label="Expense title" value={values.title} onChange={value => update('title', value)} required />
          <ExpenseField label="Expense category" value={values.categoryName} onChange={value => update('categoryName', value)} options={[...expenseFormCategories]} required />
          <ExpenseField label="Expense date" type="date" value={values.expenseDate} onChange={value => update('expenseDate', value)} required />
          <ExpenseField label="Amount (₹)" type="number" min="0.01" value={values.amount} onChange={value => update('amount', value)} required />
          <ExpenseField label="Payment method" value={values.paymentMethod} onChange={value => update('paymentMethod', value)} options={[...expensePaymentMethods]} required />
          <ExpenseField label="Branch" value={demoBranches.find(branch => branch.id === values.branchId)?.name ?? ''} onChange={value => update('branchId', demoBranches.find(branch => branch.name === value)?.id ?? '')} options={demoBranches.map(branch => branch.name)} required />
          <ExpenseField label="Paid to / vendor name" value={values.vendor} onChange={value => update('vendor', value)} />
          <label className="expense-field expense-attachment-upload">
            <span>Bill / receipt attachment</span>
            <input ref={fileInput} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={event => selectAttachment(event.target.files?.[0])} />
            <small>PDF, JPG, JPEG or PNG</small>
          </label>
          <ExpenseField label="Description / remarks" value={values.description} onChange={value => update('description', value)} multiline />
        </div>

        {attachmentError && <p className="expense-field-error" role="alert">{attachmentError}</p>}
        {values.billFileName && (
          <div className="expense-attachment-preview">
            {attachmentIsImage
              ? <img src={values.billFileDataUrl} alt={`Preview of ${values.billFileName}`} />
              : <FileText size={26} aria-hidden="true" />}
            <div>
              <strong>{values.billFileName}</strong>
              {values.billFileDataUrl && <a href={values.billFileDataUrl} target="_blank" rel="noreferrer">Preview attachment</a>}
            </div>
            <button type="button" className="expense-icon-button" onClick={() => {
              update('billFileName', '')
              update('billFileDataUrl', '')
              if (fileInput.current) fileInput.current.value = ''
            }} aria-label="Remove attachment"><Trash2 size={17} /></button>
          </div>
        )}

        {errors.length > 0 && <ul className="expense-validation-errors" role="alert">{errors.map(error => <li key={error}>{error}</li>)}</ul>}
        <ExpenseNotice>Expenses are stored in local demo state only. Saving here does not create a server record.</ExpenseNotice>
        <div className="expense-form-actions">
          {onCancel && <button type="button" className="expense-button expense-button--secondary" onClick={onCancel}>Cancel</button>}
          <button type="button" className="expense-button expense-button--secondary" onClick={resetForm}><RotateCcw size={17} /> Reset</button>
          <button type="submit" className="expense-button"><Save size={17} /> Save Expense</button>
        </div>
      </form>
    </ExpensePanel>
  )
}
