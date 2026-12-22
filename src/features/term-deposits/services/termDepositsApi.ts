import apiClient from '../../../services/apiClient'
import type {
  RDAccount,
  RDAccountDetails,
  RDAccountPayment,
  RDCollector,
  RDFrequency,
  RDMember,
} from '../types'

export type RDAccountInput = {
  memberId: string
  nomineeName: string
  nomineeRelationship: string
  nomineeDateOfBirth: string
  nomineeProof: string
  productName: string
  installmentAmount: number
  frequency: RDFrequency
  annualRate: number
  tenurePeriods: number
  lockPeriod: number
  lockPeriodFrequency: RDFrequency
  gracePeriodDays: number
  startDate: string
  collectedById?: string
  status: 'Active' | 'Draft'
}

export const termDepositsApi = {
  listMembers(search = '', signal?: AbortSignal) {
    return apiClient.get<{ data: RDMember[] }>('/term-deposits/members', {
      params: search ? { search } : undefined,
      signal,
    }).then(response => response.data.data)
  },
  listCollectors(signal?: AbortSignal) {
    return apiClient.get<{ data: RDCollector[] }>('/term-deposits/collectors', { signal })
      .then(response => response.data.data)
  },
  listAccounts(signal?: AbortSignal) {
    return apiClient.get<{ data: RDAccount[] }>('/term-deposit-accounts', { signal })
      .then(response => response.data.data)
  },
  createAccount(input: RDAccountInput) {
    return apiClient.post<{ account: RDAccount }>('/term-deposit-accounts', input)
      .then(response => response.data.account)
  },
  getAccount(id: string, signal?: AbortSignal) {
    return apiClient.get<{ account: RDAccountDetails; payments: RDAccountPayment[] }>(
      `/term-deposit-accounts/${encodeURIComponent(id)}`,
      { signal },
    ).then(response => response.data)
  },
  collect(id: string, input: {
    paymentMethod: RDAccountPayment['paymentMethod']
    reference?: string
    idempotencyKey: string
  }) {
    return apiClient.post<{ account: RDAccountDetails; payment: RDAccountPayment }>(
      `/term-deposit-accounts/${encodeURIComponent(id)}/collections`,
      input,
    ).then(response => response.data)
  },
  closeAccount(id: string, input: {
    type: 'Maturity' | 'Early'
    reference: string
    reason?: string
  }) {
    return apiClient.post<{ account: RDAccountDetails }>(
      `/term-deposit-accounts/${encodeURIComponent(id)}/closure`,
      input,
    ).then(response => response.data.account)
  },
}
