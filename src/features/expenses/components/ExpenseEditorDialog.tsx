import { useState } from 'react'
import { demoBranches, demoExpenseCategories } from '../data/demoExpenseData'
import type { ExpenseDraft, ExpenseRecord } from '../types'
import { validateExpenseDraft } from '../utils/expenseCalculations'
import { ExpenseConfirmDialog, ExpenseDialog, ExpenseField, ExpenseNotice } from './ExpenseUI'

function emptyDraft(): ExpenseDraft {
  return {
    title: '',
    categoryId: '',
    expenseDate: '',
    amount: '',
    gstAmount: '0',
    vendor: '',
    invoiceNumber: '',
    locationType: 'Head Office',
    branchId: '',
    paymentMethod: '',
    paymentReference: '',
    paidAmount: '0',
    description: '',
    billFileName: '',
    notes: '',
  }
}

function draftFromExpense(expense: ExpenseRecord): ExpenseDraft {
  return {
    title: expense.title,
    categoryId: expense.categoryId,
    expenseDate: expense.expenseDate,
    amount: expense.amount,
    gstAmount: expense.gstAmount,
    vendor: expense.vendor,
    invoiceNumber: expense.invoiceNumber ?? '',
    locationType: expense.locationType,
    branchId: expense.branchId ?? '',
    paymentMethod: expense.paymentMethod ?? '',
    paymentReference: expense.paymentReference ?? '',
    paidAmount: expense.paidAmount,
    description: expense.description ?? '',
    billFileName: expense.billFileName ?? '',
    notes: expense.notes ?? '',
  }
}

export default function ExpenseEditorDialog({ open, initialExpense, onClose }: {
  open: boolean
  initialExpense?: ExpenseRecord
  onClose: () => void
}) {
  const [draft, setDraft] = useState<ExpenseDraft>(() => initialExpense ? draftFromExpense(initialExpense) : emptyDraft())
  const [errors, setErrors] = useState<string[]>([])
  const [validationMessage, setValidationMessage] = useState('')
  const [isDirty, setIsDirty] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  function updateDraft<Key extends keyof ExpenseDraft>(key: Key, value: ExpenseDraft[Key]) {
    setDraft(current => ({ ...current, [key]: value }))
    setIsDirty(true)
    setErrors([])
    setValidationMessage('')
  }

  function validateDraft() {
    const validationErrors = validateExpenseDraft(draft)
    setErrors(validationErrors)
    setValidationMessage(validationErrors.length ? '' : 'The fields pass frontend validation. No expense or payment has been saved.')
  }

  function requestClose() {
    if (isDirty) setConfirmDiscard(true)
    else onClose()
  }

  return (
    <>
      <ExpenseDialog
        open={open && !confirmDiscard}
        title={initialExpense ? 'Edit expense' : 'Add expense'}
        description="Complete the expense details for review. This preview validates input only and does not create, approve or pay an expense."
        onClose={requestClose}
        footer={<>
          <button type="button" className="expense-button expense-button--secondary" onClick={requestClose}>Cancel</button>
          <button type="button" className="expense-button" onClick={validateDraft}>Validate draft</button>
        </>}
      >
        <div className="expense-form-grid">
          <ExpenseField label="Expense title" value={draft.title} onChange={value => updateDraft('title', value)} required />
          <label className="expense-field"><span>Expense category *</span><select value={draft.categoryId} onChange={event => updateDraft('categoryId', event.target.value)} required><option value="">Select category</option>{demoExpenseCategories.map(category => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
          <ExpenseField label="Expense date" type="date" value={draft.expenseDate} onChange={value => updateDraft('expenseDate', value)} required />
          <ExpenseField label="Amount before GST (INR)" type="number" min="0.01" value={draft.amount} onChange={value => updateDraft('amount', value)} required />
          <ExpenseField label="GST amount (INR), if applicable" type="number" min="0" value={draft.gstAmount} onChange={value => updateDraft('gstAmount', value)} />
          <ExpenseField label="Vendor" value={draft.vendor} onChange={value => updateDraft('vendor', value)} required />
          <ExpenseField label="Invoice number" value={draft.invoiceNumber} onChange={value => updateDraft('invoiceNumber', value)} />
          <ExpenseField label="Allocation type" value={draft.locationType} options={['Head Office', 'Branch']} onChange={value => {
            updateDraft('locationType', value === 'Branch' ? 'Branch' : 'Head Office')
            if (value === 'Head Office') updateDraft('branchId', '')
          }} required />
          <ExpenseField label="Branch allocation" value={demoBranches.find(branch => branch.id === draft.branchId)?.name ?? ''} options={demoBranches.filter(branch => branch.type === 'Branch').map(branch => branch.name)} onChange={value => updateDraft('branchId', demoBranches.find(branch => branch.name === value)?.id ?? '')} disabled={draft.locationType !== 'Branch'} required={draft.locationType === 'Branch'} />
          <ExpenseField label="Payment method" value={draft.paymentMethod} options={['Bank transfer', 'Cheque', 'Cash', 'UPI', 'Card']} onChange={value => updateDraft('paymentMethod', value)} />
          <ExpenseField label="Payment reference" value={draft.paymentReference} onChange={value => updateDraft('paymentReference', value)} />
          <ExpenseField label="Paid amount (INR)" type="number" min="0" value={draft.paidAmount} onChange={value => updateDraft('paidAmount', value)} />
          <ExpenseField label="Bill / invoice attachment" type="file" value={draft.billFileName} onChange={value => updateDraft('billFileName', value)} />
          <ExpenseField label="Description" value={draft.description} onChange={value => updateDraft('description', value)} multiline />
          <ExpenseField label="Notes" value={draft.notes} onChange={value => updateDraft('notes', value)} multiline />
        </div>
        <ExpenseNotice tone="warning">Payment details entered here are not a payment instruction. Outstanding balances are calculated from approved amount minus paid amount.</ExpenseNotice>
        {errors.length > 0 && <ul className="expense-validation-errors" role="alert">{errors.map(error => <li key={error}>{error}</li>)}</ul>}
        {validationMessage && <p className="expense-validation-success" role="status">{validationMessage}</p>}
      </ExpenseDialog>
      <ExpenseConfirmDialog
        open={confirmDiscard}
        title="Discard this form preview?"
        description="The entered values have not been saved. Discarding closes the preview and clears them."
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => { setConfirmDiscard(false); onClose() }}
      />
    </>
  )
}
