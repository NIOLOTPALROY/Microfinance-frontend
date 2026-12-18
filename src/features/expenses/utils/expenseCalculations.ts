import type { ExpenseFormValues, ExpenseMoney, ExpensePaymentStatus, ExpenseRecord, ExpenseDraft } from '../types'

function toAmount(value: ExpenseMoney) {
  const amount = Number(value)
  return Number.isFinite(amount) && amount >= 0 ? amount : null
}

export function calculateOutstandingExpense(expense: Pick<ExpenseRecord, 'approvedAmount' | 'paidAmount'>): number | null {
  const approvedAmount = toAmount(expense.approvedAmount)
  const paidAmount = toAmount(expense.paidAmount)
  if (approvedAmount === null || paidAmount === null || paidAmount > approvedAmount) return null
  return approvedAmount - paidAmount
}

export function getExpensePaymentStatus(expense: Pick<ExpenseRecord, 'approvedAmount' | 'paidAmount'>): ExpensePaymentStatus {
  const approvedAmount = toAmount(expense.approvedAmount)
  const paidAmount = toAmount(expense.paidAmount)
  if (approvedAmount === null || paidAmount === null || paidAmount > approvedAmount) return 'Needs review'
  if (paidAmount === 0) return 'Unpaid'
  if (paidAmount < approvedAmount) return 'Partially Paid'
  return 'Paid'
}

export function validateExpenseDraft(draft: ExpenseDraft) {
  const errors: string[] = []
  const amount = toAmount(draft.amount)
  const gstAmount = toAmount(draft.gstAmount)
  const paidAmount = toAmount(draft.paidAmount)

  if (!draft.title.trim()) errors.push('Enter an expense title.')
  if (!draft.categoryId) errors.push('Choose an expense category.')
  if (!draft.expenseDate) errors.push('Choose an expense date.')
  if (!draft.vendor.trim()) errors.push('Enter a vendor.')
  if (!draft.locationType) errors.push('Choose Head Office or a branch.')
  if (draft.locationType === 'Branch' && !draft.branchId) errors.push('Choose a branch allocation.')
  if (amount === null || amount <= 0) errors.push('Enter an amount greater than zero.')
  if (gstAmount === null) errors.push('GST amount must be zero or greater.')
  if (paidAmount === null) errors.push('Paid amount must be zero or greater.')
  if (paidAmount !== null && amount !== null && gstAmount !== null && paidAmount > amount + gstAmount) {
    errors.push('Paid amount cannot exceed the entered amount plus GST.')
  }
  if (paidAmount !== null && paidAmount > 0 && !draft.paymentReference.trim()) {
    errors.push('Enter a payment reference when a paid amount is recorded.')
  }

  return errors
}

export function validateExpenseForm(values: ExpenseFormValues) {
  const errors: string[] = []
  const amount = Number(values.amount)

  if (!values.title.trim()) errors.push('Enter an expense title.')
  if (!values.categoryName) errors.push('Choose an expense category.')
  if (!values.expenseDate) errors.push('Choose an expense date.')
  if (!Number.isFinite(amount) || amount <= 0) errors.push('Enter an amount greater than zero.')
  if (!values.paymentMethod) errors.push('Choose a payment method.')
  if (!values.branchId) errors.push('Choose a branch.')

  return errors
}
