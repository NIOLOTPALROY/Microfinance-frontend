import apiClient from '../../../services/apiClient'
import type {
  CapitalContribution,
  CompanyAuditLog,
  CompanyProfitAndLoss,
  CompanyReportId,
  CompanyReportResponse,
  Director,
  DividendAllocation,
  DividendApproval,
  DividendDeclaration,
  DividendPayment,
  ShareAllotment,
  ShareClass,
  Shareholder,
  VerificationStatus,
} from '../types'

export type DirectorInput = Omit<Director, 'id' | 'directorId'>
export type CapitalContributionInput = Omit<CapitalContribution, 'id' | 'verificationStatus'> & {
  verificationStatus?: VerificationStatus
}
export type ShareholderInput = Omit<Shareholder, 'id' | 'shareholderId'>
export type ShareClassInput = Omit<ShareClass, 'id'>
export type ShareAllotmentInput = Omit<ShareAllotment, 'id' | 'verificationStatus'> & {
  verificationStatus?: VerificationStatus
}
export type DividendDeclarationInput = Omit<DividendDeclaration, 'id' | 'status'>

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
  listDirectors(signal?: AbortSignal) {
    return get<Director[]>('/company/directors', signal)
  },
  createDirector(input: DirectorInput) {
    return post<Director>('/company/directors', input)
  },
  updateDirector(id: string, input: Partial<DirectorInput>) {
    return patch<Director>(idPath('/company/directors', id), input)
  },
  deleteDirector(id: string) {
    return apiClient.delete<void>(idPath('/company/directors', id)).then(response => response.data)
  },

  listShareholders(signal?: AbortSignal) {
    return get<Shareholder[]>('/company/shareholders', signal)
  },
  createShareholder(input: ShareholderInput) {
    return post<Shareholder>('/company/shareholders', input)
  },
  listShareClasses(signal?: AbortSignal) {
    return get<ShareClass[]>('/company/share-classes', signal)
  },
  createShareClass(input: ShareClassInput) {
    return post<ShareClass>('/company/share-classes', input)
  },
  listShareAllotments(signal?: AbortSignal) {
    return get<ShareAllotment[]>('/company/share-allotments', signal)
  },
  createShareAllotment(input: ShareAllotmentInput) {
    return post<ShareAllotment>('/company/share-allotments', input)
  },

  listCapitalContributions(signal?: AbortSignal) {
    return get<CapitalContribution[]>('/company/contributions', signal)
  },
  createCapitalContribution(input: CapitalContributionInput) {
    return post<CapitalContribution>('/company/contributions', input)
  },
  verifyCapitalContribution(id: string, input: { status: VerificationStatus; remarks: string }) {
    return patch<CapitalContribution>(`${idPath('/company/contributions', id)}/verification`, input)
  },

  getProfitAndLoss(financialYear: string, signal?: AbortSignal) {
    return get<CompanyProfitAndLoss>('/company/profit-loss', signal, { financialYear })
  },
  listDividendDeclarations(signal?: AbortSignal) {
    return get<DividendDeclaration[]>('/company/dividends', signal)
  },
  createDividendDeclaration(input: DividendDeclarationInput) {
    return post<DividendDeclaration>('/company/dividends', input)
  },
  submitDividendDeclaration(id: string) {
    return post<DividendDeclaration>(`${idPath('/company/dividends', id)}/submit`, {})
  },
  listDividendAllocations(declarationId: string, signal?: AbortSignal) {
    return get<DividendAllocation[]>(`${idPath('/company/dividends', declarationId)}/allocations`, signal)
  },
  listDividendApprovals(signal?: AbortSignal) {
    return get<DividendApproval[]>('/company/dividend-approvals', signal)
  },
  approveDividend(id: string, input: { remarks: string; authorizationReference: string }) {
    return post<DividendApproval>(`${idPath('/company/dividends', id)}/approve`, input)
  },
  rejectDividend(id: string, input: { reason: string; remarks: string }) {
    return post<DividendApproval>(`${idPath('/company/dividends', id)}/reject`, input)
  },
  listDividendPayments(signal?: AbortSignal) {
    return get<DividendPayment[]>('/company/dividend-payments', signal)
  },
  processDividendPayment(id: string, input: { paymentReference: string; paymentDate: string }) {
    return post<DividendPayment>(`${idPath('/company/dividend-payments', id)}/process`, input)
  },

  listAuditHistory(signal?: AbortSignal) {
    return get<CompanyAuditLog[]>('/company/audit-history', signal)
  },
  getReport(reportId: CompanyReportId, financialYear: string, signal?: AbortSignal) {
    return get<CompanyReportResponse>(`/company/reports/${reportId}`, signal, { financialYear })
  },
}
