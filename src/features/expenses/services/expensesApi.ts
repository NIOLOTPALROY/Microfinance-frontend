import apiClient from '../../../services/apiClient'
import type {
  ExpenseApprovalRecord,
  ExpenseCategory,
  ExpenseDraft,
  ExpenseFilters,
  ExpenseRecord,
  ExpenseOptions,
  ExpenseReportId,
  ExpenseReportResponse,
  ExpensePayment,
  RecurringExpense,
} from '../types'

export type ExpensePageResponse = {
  data: ExpenseRecord[]
  total: number
  page: number
  pageSize: number
}

export type ExpenseCategoryInput = Pick<ExpenseCategory, 'name' | 'description' | 'monthlyBudget' | 'annualBudget'> & {
  parentCategoryId?: string
}
export type RecurringExpenseInput = Pick<RecurringExpense, 'title' | 'categoryId' | 'vendor' | 'locationType' | 'branchId' | 'frequency' | 'amount' | 'paymentMethod' | 'nextDueDate'>
export type ExpenseReceiptUploadResponse = {
  method: 'POST'
  file_field: 'file'
  key: string
  url: string
  fields: Record<string, string>
  expires_in: number
}

export const expensesApi = {
  listExpenses(filters: ExpenseFilters, signal?: AbortSignal) {
    return apiClient.get<ExpensePageResponse>('/expenses', { params: filters, signal }).then(response => response.data)
  },
  getExpenseSummary(filters: ExpenseFilters, signal?: AbortSignal) {
    return apiClient.get<{ count: number; totalAmount: string }>('/expenses/summary', { params: filters, signal }).then(response => response.data)
  },
  getApprovalSummary(signal?: AbortSignal) {
    return apiClient.get<{ pending: number; approved: number; returnedForCorrection: number }>('/expense-approvals/summary', { signal }).then(response => response.data)
  },
  createExpense(input: ExpenseDraft) {
    return apiClient.post<ExpenseRecord>('/expenses', input).then(response => response.data)
  },
  updateExpense(id: string, input: Partial<ExpenseDraft>) {
    return apiClient.patch<ExpenseRecord>(`/expenses/${encodeURIComponent(id)}`, input).then(response => response.data)
  },
  listCategories(signal?: AbortSignal) {
    return apiClient.get<ExpenseCategory[]>('/expense-categories', { signal }).then(response => response.data)
  },
  listManagedCategories(signal?: AbortSignal) {
    return apiClient.get<ExpenseCategory[]>('/expense-categories/manage', { signal }).then(response => response.data)
  },
  getOptions(signal?: AbortSignal) {
    return apiClient.get<ExpenseOptions>('/expense-options', { signal }).then(response => response.data)
  },
  createCategory(input: ExpenseCategoryInput) {
    return apiClient.post<ExpenseCategory>('/expense-categories', input).then(response => response.data)
  },
  updateCategory(id: string, input: Partial<ExpenseCategoryInput> & { isActive?: boolean }) {
    return apiClient.patch<ExpenseCategory>(`/expense-categories/${encodeURIComponent(id)}`, input).then(response => response.data)
  },
  deactivateCategory(id: string) {
    return apiClient.post<ExpenseCategory>(`/expense-categories/${encodeURIComponent(id)}/deactivate`, {}).then(response => response.data)
  },
  listRecurringExpenses(signal?: AbortSignal) {
    return apiClient.get<RecurringExpense[]>('/recurring-expenses', { signal }).then(response => response.data)
  },
  createRecurringExpense(input: RecurringExpenseInput) {
    return apiClient.post<RecurringExpense>('/recurring-expenses', input).then(response => response.data)
  },
  updateRecurringExpense(id: string, status: 'Active' | 'Paused') {
    return apiClient.patch<RecurringExpense>(`/recurring-expenses/${encodeURIComponent(id)}`, { status }).then(response => response.data)
  },
  generateRecurringDraft(id: string) {
    return apiClient.post<ExpenseRecord>(`/recurring-expenses/${encodeURIComponent(id)}/generate-draft`, {}).then(response => response.data)
  },
  listExpenseApprovals(signal?: AbortSignal) {
    return apiClient.get<ExpenseApprovalRecord[]>('/expense-approvals', { signal }).then(response => response.data)
  },
  reviewExpense(id: string, input: { decision: 'Approved' | 'Rejected' | 'Returned for correction'; remarks: string }) {
    return apiClient.post<ExpenseApprovalRecord>(`/expense-approvals/${encodeURIComponent(id)}/decision`, input).then(response => response.data)
  },
  recordExpensePayment(id: string, input: { amount: string; paymentMethod: string; paymentReference: string; paymentDate: string }) {
    return apiClient.post<ExpenseRecord>(`/expenses/${encodeURIComponent(id)}/payments`, input).then(response => response.data)
  },
  listExpensePayments(id: string, signal?: AbortSignal) {
    return apiClient.get<ExpensePayment[]>(`/expenses/${encodeURIComponent(id)}/payments`, { signal }).then(response => response.data)
  },
  getReceipt(id: string) {
    return apiClient.get<{ url: string; expires_in: number }>(`/expenses/${encodeURIComponent(id)}/receipt`).then(response => response.data)
  },
  getExpenseReport(reportId: ExpenseReportId, filters: { from?: string; to?: string; branchId?: string; categoryId?: string }, signal?: AbortSignal) {
    return apiClient.get<ExpenseReportResponse>(`/expense-reports/${reportId}`, { params: filters, signal }).then(response => response.data)
  },
  uploadReceipt(file: File) {
    const contentType = file.type || ({
      pdf: 'application/pdf',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
    }[file.name.split('.').at(-1)?.toLowerCase() ?? ''])
    if (!contentType || !['application/pdf', 'image/jpeg', 'image/png'].includes(contentType)) {
      throw new Error('Choose a PDF, JPG, JPEG, or PNG receipt.')
    }
    return apiClient.post<ExpenseReceiptUploadResponse>('/expenses/receipts/upload', {
      content_type: contentType,
      content_length: file.size,
      file_name: file.name,
    }).then(async response => {
      const upload = response.data
      const formData = new FormData()
      Object.entries(upload.fields).forEach(([key, value]) => formData.append(key, value))
      formData.append(upload.file_field, file)
      const result = await fetch(upload.url, { method: upload.method, body: formData })
      if (!result.ok) throw new Error(`Receipt upload failed with status ${result.status}.`)
      return { billFileKey: upload.key, billFileName: file.name }
    })
  },
}
