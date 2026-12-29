import axios from 'axios'
import apiClient from '../../../../services/apiClient'
import type {
  LoanApplicationStatus,
  LoanDisbursementProof,
  PersonalLoanApplication,
  PersonalLoanApplicationDraft,
  GroupLoanApplicationDraft,
  GroupLoanApplication,
  LoanApplicationListItem,
} from '../types'

type SaveStatus = Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>

export type LoanOfficer = {
  id: string
  name: string
  employeeNumber?: string
}

export type ApplicationListFilters = {
  page: number
  limit: number
  search?: string
  branch?: string
  status?: string
  employee?: string
  from?: string
  to?: string
  loanType?: 'Personal' | 'Group'
}

export type ApplicationListPage = {
  data: LoanApplicationListItem[]
  total: number
  page: number
  limit: number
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
    return error.message || 'The personal loan request could not be completed.'
  }
  return error instanceof Error ? error.message : 'The personal loan request could not be completed.'
}

async function list(filters: ApplicationListFilters, signal?: AbortSignal): Promise<ApplicationListPage> {
  try {
    const response = await apiClient.get<ApplicationListPage>('/loan-applications', {
      params: filters,
      signal,
    })
    return response.data
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function get(applicationId: string): Promise<PersonalLoanApplication> {
  try {
    if (applicationId.startsWith('GLA-')) {
      const response = await apiClient.get<{ application: GroupLoanApplication }>(
        `/group-loan-applications/${encodeURIComponent(applicationId)}`,
      )
      return response.data.application as unknown as PersonalLoanApplication
    }
    const response = await apiClient.get<{ application: PersonalLoanApplication }>(
      `/personal-loan-applications/${encodeURIComponent(applicationId)}`,
    )
    return response.data.application
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function listLoanOfficers(signal?: AbortSignal): Promise<LoanOfficer[]> {
  try {
    const response = await apiClient.get<{ employees: LoanOfficer[] }>(
      '/personal-loan-officers',
      { signal },
    )
    return response.data.employees
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function save(
  application: PersonalLoanApplicationDraft | GroupLoanApplicationDraft,
  status: SaveStatus,
  existingId?: string,
): Promise<PersonalLoanApplication> {
  try {
    const body = { application, status }
    const endpoint = application.loanType === 'Group'
      ? '/group-loan-applications'
      : '/personal-loan-applications';
    if (application.loanType === 'Group') {
      const response = existingId
        ? await apiClient.patch<{ application: GroupLoanApplication }>(
            `${endpoint}/${encodeURIComponent(existingId)}`,
            body,
          )
        : await apiClient.post<{ application: GroupLoanApplication }>(endpoint, body)
      return response.data.application as unknown as PersonalLoanApplication
    }
    const response = existingId
      ? await apiClient.patch<{ application: PersonalLoanApplication }>(
          `/personal-loan-applications/${encodeURIComponent(existingId)}`,
          body,
        )
      : await apiClient.post<{ application: PersonalLoanApplication }>(
          endpoint,
          body,
        )
    return response.data.application
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function verify(
  applicationId: string,
  decision: 'pass' | 'return',
  note?: string,
): Promise<PersonalLoanApplication> {
  try {
    const response = await apiClient.post<{ application: PersonalLoanApplication }>(
      `/personal-loan-applications/${encodeURIComponent(applicationId)}/verify`,
      { decision, note },
    )
    return response.data.application
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function decide(
  applicationId: string,
  decision: 'accept' | 'reject',
  note?: string,
): Promise<PersonalLoanApplication> {
  try {
    const response = await apiClient.post<{ application: PersonalLoanApplication }>(
      `/personal-loan-applications/${encodeURIComponent(applicationId)}/decision`,
      { decision, note },
    )
    return response.data.application
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function rejectDisbursement(applicationId: string, note: string): Promise<PersonalLoanApplication> {
  try {
    const response = await apiClient.post<{ application: PersonalLoanApplication }>(
      `/personal-loan-applications/${encodeURIComponent(applicationId)}/disbursement-rejection`,
      { note },
    )
    return response.data.application
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function disburse(applicationId: string, disbursementDate?: string): Promise<string> {
  try {
    const response = await apiClient.post<{ account: { id: string } }>(
      `/personal-loan-applications/${encodeURIComponent(applicationId)}/disburse`,
      { disbursementDate },
    )
    return response.data.account.id
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function getDisbursementProof(applicationId: string): Promise<LoanDisbursementProof | null> {
  try {
    const response = await apiClient.get<{ proof: LoanDisbursementProof | null }>(
      `/personal-loan-applications/${encodeURIComponent(applicationId)}/disbursement-proof`,
    )
    return response.data.proof
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

export default {
  list,
  get,
  listLoanOfficers,
  save,
  verify,
  decide,
  rejectDisbursement,
  getDisbursementProof,
  disburse,
}
