import axios from 'axios'
import apiClient from '../../../../services/apiClient'
import type {
  LoanApplicationStatus,
  PersonalLoanApplication,
  PersonalLoanApplicationDraft,
} from '../types'

type SaveStatus = Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>

export type LoanOfficer = {
  id: string
  name: string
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

async function list(signal?: AbortSignal): Promise<PersonalLoanApplication[]> {
  try {
    const response = await apiClient.get<{ data: PersonalLoanApplication[] }>(
      '/personal-loan-applications',
      { signal },
    )
    return response.data.data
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
  application: PersonalLoanApplicationDraft,
  status: SaveStatus,
  existingId?: string,
): Promise<PersonalLoanApplication> {
  try {
    const body = { application, status }
    const response = existingId
      ? await apiClient.patch<{ application: PersonalLoanApplication }>(
          `/personal-loan-applications/${encodeURIComponent(existingId)}`,
          body,
        )
      : await apiClient.post<{ application: PersonalLoanApplication }>(
          '/personal-loan-applications',
          body,
        )
    return response.data.application
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

export default { list, listLoanOfficers, save }
