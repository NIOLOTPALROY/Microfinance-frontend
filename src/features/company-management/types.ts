export type CompanyMoney = string

export type DirectorStatus = 'Active' | 'Inactive' | 'Pending verification'
export type VerificationStatus = 'Pending' | 'Verified' | 'Rejected' | 'Not verified'
export type DividendStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Payment Processing'
  | 'Paid'

export type Director = {
  id: string
  directorId: string
  fullName: string
  photographUrl?: string
  mobileNumber?: string
  email?: string
  address?: string
  pan?: string
  din?: string
  appointmentDate?: string
  status: DirectorStatus
  notes?: string
}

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

export type ShareClass = {
  id: string
  name: string
  faceValue: CompanyMoney
  dividendEligible: boolean
  verificationStatus: VerificationStatus
}

export type Shareholder = {
  id: string
  shareholderId: string
  legalName: string
  shareholderType: 'Director' | 'Individual' | 'Entity'
  verificationStatus: VerificationStatus
}

export type ShareAllotment = {
  id: string
  shareholderId: string
  shareClassId: string
  numberOfShares: number
  faceValue: CompanyMoney
  issuePrice: CompanyMoney
  allotmentDate: string
  ownershipPercentage?: string
  dividendRightsPercentage?: string
  certificateReference?: string
  supportingDocumentUrl?: string
  verificationStatus: VerificationStatus
}

export type CompanyProfitAndLoss = {
  financialYear: string
  interestIncome: CompanyMoney
  processingFeeIncomeExcludingGst: CompanyMoney
  otherIncome: CompanyMoney
  operatingExpenses: CompanyMoney
  employeeExpenses: CompanyMoney
  rentAndAdministrativeExpenses: CompanyMoney
  loanLossProvisions: CompanyMoney
  depreciation: CompanyMoney
  taxExpenses: CompanyMoney
  netProfit: CompanyMoney
  retainedEarnings: CompanyMoney
  eligibleDistributableProfits: CompanyMoney
}

export type DividendDeclaration = {
  id: string
  financialYear: string
  declarationDate?: string
  eligibleDistributableProfit: CompanyMoney
  proposedDividendAmount: CompanyMoney
  dividendPercentage?: string
  amountPerShare?: CompanyMoney
  applicableShareClassId: string
  boardApprovalReference?: string
  shareholderApprovalReference?: string
  rbiComplianceVerified: boolean
  taxAndStatutoryDeductions: CompanyMoney
  status: DividendStatus
}

export type DividendAllocation = {
  id: string
  declarationId: string
  shareholderId: string
  verifiedDividendRightsPercentage: string
  grossAmount: CompanyMoney
  deductions: CompanyMoney
  netAmount: CompanyMoney
}

export type DividendPayment = {
  id: string
  allocationId: string
  paymentReference?: string
  paymentDate?: string
  amount: CompanyMoney
  status: 'Pending' | 'Processing' | 'Paid' | 'Failed'
}

export type DividendApproval = {
  id: string
  declarationId: string
  stage: 'Board' | 'Shareholder' | 'Compliance' | 'Company'
  approverName?: string
  status: 'Pending' | 'Approved' | 'Rejected'
  approvalDate?: string
  remarks?: string
  rejectionReason?: string
  supportingDocumentUrl?: string
}

export type CompanyAuditLog = {
  id: string
  entityType: string
  entityId: string
  action: string
  actorName: string
  occurredAt: string
  remarks?: string
}

export type CompanyReportId =
  | 'director-contributions'
  | 'shareholding'
  | 'dividend-distribution'
  | 'director-dividend-history'
  | 'company-profit-loss'
  | 'dividend-payments'
  | 'financial-year-comparison'

export type CompanyReportRow = Record<string, string | number>

export type CompanyReportResponse = {
  rows: CompanyReportRow[]
  columns: Array<{ key: string; label: string }>
  total: number
}
