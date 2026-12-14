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
  product: string
  purpose: string
  guarantor: {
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
  schedule: LoanInstallment[]
  transactions: LoanAccountTransaction[]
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

async function list(signal?: AbortSignal): Promise<LoanAccountSummary[]> {
  try {
    const response = await apiClient.get<{ data: Array<Omit<LoanAccountSummary, 'accountNo'> & { accountNo?: string }> }>(
      '/personal-loan-accounts',
      { signal },
    )
    return response.data.data.map(normalizeSummary)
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

export default { list, listOverdue, get, recordRepayment }
