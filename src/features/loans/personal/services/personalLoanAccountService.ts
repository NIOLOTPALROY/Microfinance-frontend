import axios from 'axios'
import apiClient from '../../../../services/apiClient'

export type LoanAccountStatus = 'Active' | 'Closed'

export type LoanAccountSummary = {
  id: string
  accountNo: string
  applicationId: string
  memberRecordId: string
  memberId: string
  customerName: string
  mobileNumber: string
  branch: string
  loanDate: string
  amount: number
  interest: number
  payable: number
  payment: number
  due: number
  status: LoanAccountStatus
  product?: string
  purpose?: string
  guarantor?: {
    name: string
    relationship: string
    mobileNumber: string
    address: string
    identityVerificationStatus: string
  }
}

export type LoanInstallment = {
  installmentNumber: number
  dueDate: string
  amount: number
  paidAmount: number
  status: 'Pending' | 'Partial' | 'Paid'
}

export type LoanAccountTransaction = {
  id: string
  date: string
  amount: number
  paymentMethod: 'Cash' | 'Bank transfer' | 'UPI' | 'Cheque'
  reference: string | null
  receivedBy: string
}

export type LoanAccount = LoanAccountSummary & {
  collectorId: string | null
  officerName: string | null
  product: string
  purpose: string
  guarantor: NonNullable<LoanAccountSummary['guarantor']>
  schedule: LoanInstallment[]
  transactions: LoanAccountTransaction[]
}

export type LoanAccountPage = {
  data: LoanAccountSummary[]
  total: number
  page: number
  limit: number
}

export type LoanAccountListQuery = {
  search?: string
  status?: LoanAccountStatus
  page: number
  limit: number
}

export type OverdueLoanAccount = LoanAccountSummary & {
  overdueAmount: number
  daysPastDue: number
  nextDueDate: string
}

export type RepaymentInput = {
  amount: number
  paymentMethod: LoanAccountTransaction['paymentMethod']
  reference?: string
  notes?: string
}

export type CollectionInstallment = {
  id: string
  accountId: string
  accountNo: string
  memberRecordId: string
  memberId: string
  customerName: string
  mobileNumber: string
  branch: string
  product: string
  installmentNumber: number
  dueDate: string
  amount: number
  paidAmount: number
  outstanding: number
  status: LoanInstallment['status']
  daysPastDue: number
}

export type CollectionInstallmentPage = {
  data: CollectionInstallment[]
  total: number
  page: number
  limit: number
  summary: { scheduled: number; paid: number; outstanding: number }
}

export type RepaymentLedgerItem = {
  id: string
  accountNo: string
  memberId: string
  customerName: string
  branch: string
  date: string
  amount: number
  paymentMethod: LoanAccountTransaction['paymentMethod']
  reference: string | null
  receivedBy: string
}

export type RepaymentLedgerPage = {
  data: RepaymentLedgerItem[]
  total: number
  page: number
  limit: number
  totalAmount: number
}

export type CollectionFilters = {
  fromDate?: string
  toDate?: string
  search?: string
  status?: 'all' | 'unpaid' | 'overdue' | 'paid'
  page?: number
  limit?: number
}

export type RepaymentFilters = Pick<CollectionFilters, 'fromDate' | 'toDate' | 'page' | 'limit'>

export type ManualUpiPaymentClaim = {
  id: string
  accountNumber: string
  memberId: string
  memberName: string
  memberNumber: string
  amount: number
  selectedInstallmentNumber: number | null
  utr: string
  status: 'Pending' | 'Verified' | 'Rejected'
  payerUpiId: string | null
  payerName: string | null
  memberNote: string | null
  submittedAt: string
  reviewedByName: string | null
  reviewedAt: string | null
  rejectionReason: string | null
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const response = error.response?.data as unknown
    if (response && typeof response === 'object' && 'message' in response && typeof response.message === 'string') {
      return response.message
    }
    if (response && typeof response === 'object' && 'error' in response && typeof response.error === 'string') {
      return response.error
    }
    return error.message || 'The personal loan account request could not be completed.'
  }
  return error instanceof Error ? error.message : 'The personal loan account request could not be completed.'
}

function normalizeSummary(account: Omit<LoanAccountSummary, 'accountNo'> & { accountNo?: string }): LoanAccountSummary {
  return { ...account, accountNo: account.accountNo ?? account.id }
}

function normalizeAccount(account: Omit<LoanAccount, 'accountNo'> & { accountNo?: string }): LoanAccount {
  return { ...account, accountNo: account.accountNo ?? account.id }
}

async function listPage(query: LoanAccountListQuery, signal?: AbortSignal): Promise<LoanAccountPage> {
  try {
    const response = await apiClient.get<{
      data: Array<Omit<LoanAccountSummary, 'accountNo'> & { accountNo?: string }>
      total: number
      page: number
      limit: number
    }>(
      '/personal-loan-accounts',
      { params: query, signal },
    )
    return { ...response.data, data: response.data.data.map(normalizeSummary) }
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function listOverdue(signal?: AbortSignal): Promise<OverdueLoanAccount[]> {
  try {
    const response = await apiClient.get<{
      data: Array<Omit<OverdueLoanAccount, 'accountNo'> & { accountNo?: string }>
    }>('/personal-loan-accounts/overdue', { signal })
    return response.data.data.map(account => ({ ...normalizeSummary(account), ...account }))
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function get(accountNo: string, signal?: AbortSignal): Promise<LoanAccount> {
  try {
    const response = await apiClient.get<{
      account: Omit<LoanAccount, 'accountNo'> & { accountNo?: string }
    }>(`/personal-loan-accounts/${encodeURIComponent(accountNo)}`, { signal })
    return normalizeAccount(response.data.account)
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function recordRepayment(accountNo: string, input: RepaymentInput): Promise<LoanAccount> {
  try {
    const response = await apiClient.post<{
      account: Omit<LoanAccount, 'accountNo'> & { accountNo?: string }
    }>(`/personal-loan-accounts/${encodeURIComponent(accountNo)}/repayments`, input)
    return normalizeAccount(response.data.account)
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function listCollectionInstallments(
  filters: CollectionFilters,
  signal?: AbortSignal,
): Promise<CollectionInstallmentPage> {
  try {
    const response = await apiClient.get<CollectionInstallmentPage>(
      '/personal-loan-collections',
      {
        signal,
        params: {
          from_date: filters.fromDate,
          to_date: filters.toDate,
          search: filters.search,
          status: filters.status ?? 'all',
          page: filters.page ?? 1,
          limit: filters.limit ?? 50,
        },
      },
    )
    return response.data
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function listRepayments(
  filters: RepaymentFilters,
  signal?: AbortSignal,
): Promise<RepaymentLedgerPage> {
  try {
    const response = await apiClient.get<RepaymentLedgerPage>(
      '/personal-loan-repayments',
      {
        signal,
        params: {
          from_date: filters.fromDate,
          to_date: filters.toDate,
          page: filters.page ?? 1,
          limit: filters.limit ?? 50,
        },
      },
    )
    return response.data
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function listManualUpiClaims(signal?: AbortSignal): Promise<ManualUpiPaymentClaim[]> {
  try {
    const response = await apiClient.get<{ data: ManualUpiPaymentClaim[] }>(
      '/personal-loan-upi-payments',
      { signal },
    )
    return response.data.data
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function verifyManualUpiClaim(claimId: string): Promise<ManualUpiPaymentClaim> {
  try {
    const response = await apiClient.post<{ claim: ManualUpiPaymentClaim }>(
      `/personal-loan-upi-payments/${encodeURIComponent(claimId)}/verify`,
    )
    return response.data.claim
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function rejectManualUpiClaim(claimId: string, reason: string): Promise<ManualUpiPaymentClaim> {
  try {
    const response = await apiClient.post<{ claim: ManualUpiPaymentClaim }>(
      `/personal-loan-upi-payments/${encodeURIComponent(claimId)}/reject`,
      { reason },
    )
    return response.data.claim
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function listCollectors(signal: AbortSignal) {
  const response = await apiClient.get<{ data: { id: string; name: string; employeeNumber: string }[] }>(
    '/mobile-payments/collectors', { signal },
  )
  return response.data.data
}

async function assignCollector(accountNo: string, collectorId: string | null) {
  try {
    await apiClient.put(`/personal-loan-accounts/${encodeURIComponent(accountNo)}/collector`, { collectorId })
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

export default {
  listCollectors,
  assignCollector,
  listPage,
  listOverdue,
  get,
  recordRepayment,
  listCollectionInstallments,
  listRepayments,
  listManualUpiClaims,
  verifyManualUpiClaim,
  rejectManualUpiClaim,
}
