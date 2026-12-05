import apiClient from '../../../services/apiClient'
import type {
  ExpenseApprovalRecord,
  ExpenseCategory,
  ExpenseDraft,
  ExpenseFilters,
  ExpenseRecord,
  ExpenseReportId,
  ExpenseReportResponse,
  RecurringExpense,
} from '../types'

export type ExpensePageResponse = {
  data: ExpenseRecord[]
  total: number
  page: number
  pageSize: number
}

export type ExpenseCategoryInput = Omit<ExpenseCategory, 'id'>
export type RecurringExpenseInput = Omit<RecurringExpense, 'id'>

export const expensesApi = {
  listExpenses(filters: ExpenseFilters, signal?: AbortSignal) {
    return apiClient.get<ExpensePageResponse>('/expenses', { params: filters, signal }).then(response => response.data)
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
  createCategory(input: ExpenseCategoryInput) {
    return apiClient.post<ExpenseCategory>('/expense-categories', input).then(response => response.data)
  },
  updateCategory(id: string, input: Partial<ExpenseCategoryInput>) {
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
  listExpenseApprovals(signal?: AbortSignal) {
    return apiClient.get<ExpenseApprovalRecord[]>('/expense-approvals', { signal }).then(response => response.data)
  },
  reviewExpense(id: string, input: { decision: 'Approved' | 'Rejected' | 'Returned for correction'; remarks: string }) {
    return apiClient.post<ExpenseApprovalRecord>(`/expense-approvals/${encodeURIComponent(id)}/decision`, input).then(response => response.data)
  },
  recordExpensePayment(id: string, input: { amount: string; paymentMethod: string; paymentReference: string; paymentDate: string }) {
    return apiClient.post<ExpenseRecord>(`/expenses/${encodeURIComponent(id)}/payments`, input).then(response => response.data)
  },
  getExpenseReport(reportId: ExpenseReportId, filters: { from?: string; to?: string; branchId?: string; categoryId?: string }, signal?: AbortSignal) {
    return apiClient.get<ExpenseReportResponse>(`/expense-reports/${reportId}`, { params: filters, signal }).then(response => response.data)
  },
}
