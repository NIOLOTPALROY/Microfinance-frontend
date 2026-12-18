import apiClient from '../../../services/apiClient'
import type {
  CapitalContribution,
  CapitalContributionInput,
  CompanyDashboard,
  CompanyDirector,
  DirectorDesignation,
  VerificationStatus,
} from '../types'

export type CompanyDirectorInput = {
  name: string
  designation: DirectorDesignation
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
  getDashboard(signal?: AbortSignal) {
    return get<CompanyDashboard>('/company/dashboard', signal)
  },
  listDirectors(signal?: AbortSignal) {
    return get<CompanyDirector[]>('/company/directors', signal)
  },
  createDirector(input: CompanyDirectorInput) {
    return post<CompanyDirector>('/company/directors', input)
  },
  updateDirector(id: string, input: Partial<CompanyDirectorInput> & { isActive?: boolean }) {
    return patch<CompanyDirector>(idPath('/company/directors', id), input)
  },
  listCapitalContributions(signal?: AbortSignal) {
    return get<CapitalContribution[]>('/company/contributions', signal)
  },
  createCapitalContribution(input: CapitalContributionInput) {
    return post<CapitalContribution>('/company/contributions', input)
  },
  verifyCapitalContribution(id: string, input: { status: Exclude<VerificationStatus, 'Pending'>; remarks: string }) {
    return patch<CapitalContribution>(`${idPath('/company/contributions', id)}/verification`, input)
  },
}
