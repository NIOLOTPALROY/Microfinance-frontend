export type CompanyMoney = string

export type VerificationStatus = 'Pending' | 'Verified' | 'Rejected'
export type DirectorDesignation = 'Managing Director' | 'Director'

export type CapitalContribution = {
  id: string
  directorId: string
  directorName: string
  amount: CompanyMoney
  contributionDate: string
  contributionType: 'Share capital' | 'Other legally approved category'
  bankTransactionReference: string
  paymentMethod: 'Bank transfer' | 'Cheque' | 'Other approved method'
  supportingDocumentReference?: string
  verificationStatus: VerificationStatus
  remarks?: string
  createdAt: string
  verifiedAt?: string
  verifiedBy?: string
}

export type CompanyDirector = {
  id: string
  name: string
  designation: DirectorDesignation
  investment: CompanyMoney
  isActive: boolean
}

export type CompanyDashboard = {
  name: string
  directors: CompanyDirector[]
  metrics: {
    verifiedCapital: CompanyMoney
    activeDirectors: number
    loansDisbursed: number
    activeClients: number
  }
  monthlyDisbursements: Array<{ month: string; growth: number }>
}

export type CapitalContributionInput = {
  directorId: string
  amount: CompanyMoney
  contributionDate: string
  contributionType: CapitalContribution['contributionType']
  bankTransactionReference: string
  paymentMethod: CapitalContribution['paymentMethod']
  supportingDocumentReference?: string
  remarks?: string
}
