export type CompanyMoney = string

export type VerificationStatus = 'Pending' | 'Verified' | 'Rejected' | 'Not verified'

export type CapitalContribution = {
  id: string
  directorId: string
  directorName: string
  amount: CompanyMoney
  contributionDate?: string
  contributionType?: string
  bankTransactionReference?: string
  paymentMethod?: string
  supportingDocumentUrl?: string
  verificationStatus: VerificationStatus
  remarks?: string
}
