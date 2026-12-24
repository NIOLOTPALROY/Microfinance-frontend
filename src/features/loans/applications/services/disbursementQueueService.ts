import axios from 'axios'
import apiClient from '../../../../services/apiClient'
import personalLoanApplicationService, {
  type ApplicationListPage,
} from './personalLoanApplicationService'
import type { LoanApplicationListItem } from '../types'

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const response = error.response?.data as unknown
    if (response && typeof response === 'object' && 'error' in response && typeof response.error === 'string') {
      return response.error
    }
    if (response && typeof response === 'object' && 'message' in response && typeof response.message === 'string') {
      return response.message
    }
  }
  return error instanceof Error ? error.message : 'The disbursement request could not be completed.'
}

export function listPendingDisbursements(page: number, signal?: AbortSignal): Promise<ApplicationListPage> {
  return personalLoanApplicationService.list({
    page,
    limit: 25,
    status: 'Pending Disbursement',
  }, signal)
}

export async function disbursePendingApplication(application: LoanApplicationListItem): Promise<string> {
  try {
    if (application.loanType === 'Personal') {
      return await personalLoanApplicationService.disburse(application.id)
    }
    const response = await apiClient.post<{ account: { id: string } }>(
      `/group-loan-applications/${encodeURIComponent(application.id)}/disburse`,
      {},
    )
    return response.data.account.id
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}
