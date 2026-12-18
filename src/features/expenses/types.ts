export type ExpenseMoney = string

export type ExpenseApprovalStatus = 'Pending' | 'Approved' | 'Rejected' | 'Returned for correction'
export type ExpensePaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid' | 'Needs review'
export type ExpenseLocationType = 'Head Office' | 'Branch'
export type ExpenseFrequency = 'Monthly' | 'Quarterly' | 'Half-yearly' | 'Yearly'
export type ExpenseRecordStatus = 'Active' | 'Inactive'
export type ExpensePaymentMethod = 'Bank transfer' | 'Cheque' | 'Cash' | 'UPI' | 'Card'

export type ExpenseRecord = {
  id: string
  title: string
  categoryId: string
  categoryName: string
  locationType: ExpenseLocationType
  branchId?: string
  branchName: string
  vendor: string
  expenseDate: string
  amount: ExpenseMoney
  gstAmount: ExpenseMoney
  approvedAmount: ExpenseMoney
  paidAmount: ExpenseMoney
  paymentMethod?: string
  paymentReference?: string
  invoiceNumber?: string
  approvalStatus: ExpenseApprovalStatus
  createdBy: string
  approverName?: string
  approvalDate?: string
  approvalRemarks?: string
  description?: string
  notes?: string
  billFileName?: string
  billFileDataUrl?: string
  billFileKey?: string
  submittedAt?: string
  createdAt?: string
  updatedAt?: string
}

export type ExpenseFormValues = {
  title: string
  categoryName: string
  expenseDate: string
  amount: string
  paymentMethod: string
  categoryId: string
  branchId: string
  vendor: string
  description: string
  billFileName: string
  billFileDataUrl: string
  billFileKey: string
}

export type ExpenseCategory = {
  id: string
  name: string
  description: string
  parentCategoryId?: string
  status: ExpenseRecordStatus
  monthlyBudget: ExpenseMoney
  annualBudget: ExpenseMoney
}

export type RecurringExpense = {
  id: string
  title: string
  categoryId: string
  categoryName: string
  vendor: string
  locationType: ExpenseLocationType
  branchId?: string
  branchName: string
  frequency: ExpenseFrequency
  amount: ExpenseMoney
  paymentMethod: ExpensePaymentMethod
  nextDueDate: string
  status: 'Active' | 'Paused'
}

export type ExpenseBudget = {
  financialYear: string
  month: string
  categoryId: string
  allocatedBudget: ExpenseMoney
  actualExpense: ExpenseMoney
}

export type ExpenseOptions = {
  categories: ExpenseCategory[]
  branches: Array<{ id: string; name: string }>
}

export type ExpensePayment = {
  id: string
  amount: ExpenseMoney
  paymentMethod: ExpensePaymentMethod
  paymentReference: string
  paymentDate: string
  recordedBy: string
  createdAt: string
}

export type ExpenseApprovalRecord = {
  id: string
  expenseId: string
  expenseTitle: string
  vendor: string
  amount: ExpenseMoney
  categoryName: string
  branchName: string
  submittedBy: string
  submittedAt: string
  approvalStatus: ExpenseApprovalStatus
  approverName?: string
  approvalDate?: string
  remarks?: string
  rejectionReason?: string
  receiptFileName?: string
}

export type ExpenseReportId =
  | 'monthly-expense'
  | 'annual-expense'
  | 'category-expense'
  | 'branch-expense'
  | 'vendor-expense'
  | 'paid-outstanding'
  | 'budget-utilization'

export type ExpenseReportRow = Record<string, string | number>

export type ExpenseReportResponse = {
  rows: ExpenseReportRow[]
  columns: Array<{ key: string; label: string }>
  total: number
}

export type ExpenseFilters = {
  search?: string
  categoryId?: string
  branchId?: string
  approvalStatus?: ExpenseApprovalStatus | ''
  paymentStatus?: ExpensePaymentStatus | ''
  from?: string
  to?: string
  page?: number
  pageSize?: number
  sortBy?: keyof ExpenseRecord
  sortOrder?: 'asc' | 'desc'
}

export type ExpenseDraft = {
  title: string
  categoryId: string
  expenseDate: string
  amount: ExpenseMoney
  gstAmount: ExpenseMoney
  vendor: string
  invoiceNumber: string
  locationType: ExpenseLocationType
  branchId?: string
  paymentMethod: string
  paymentReference: string
  paidAmount: ExpenseMoney
  description: string
  billFileName?: string
  notes: string
  billFileKey?: string
}
