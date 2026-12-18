import apiClient from '../../../services/apiClient'
import type { CapitalContribution, VerificationStatus } from '../types'

export type CapitalContributionInput = Omit<CapitalContribution, 'id' | 'verificationStatus'> & {
  verificationStatus?: VerificationStatus
}

function get<T>(path: string, signal?: AbortSignal, params?: Record<string, string>) {
  return apiClient.get<T>(path, { signal, params }).then(response => response.data)
}

function post<T>(path: string, payload: unknown) {
  return apiClient.post<T>(path, payload).then(response => response.data)
}

function patch<T>(path: string, payload: unknown) {
  return apiClient.patch<T>(path, payload).then(response => response.data)
}

function idPath(path: string, id: string) {
  return `${path}/${encodeURIComponent(id)}`
}

export const companyManagementApi = {
  listCapitalContributions(signal?: AbortSignal) {
    return get<CapitalContribution[]>('/company/contributions', signal)
  },
  createCapitalContribution(input: CapitalContributionInput) {
    return post<CapitalContribution>('/company/contributions', input)
  },
  verifyCapitalContribution(id: string, input: { status: VerificationStatus; remarks: string }) {
    return patch<CapitalContribution>(`${idPath('/company/contributions', id)}/verification`, input)
  },
}
