import type { InterestMethod, RepaymentFrequency } from '../personal/utils/loanCalculations'

export type LoanApplicationStatus =
  | 'Draft'
  | 'Pending Verification'
  | 'Pending Approval'
  | 'Approved'
  | 'Pending Disbursement'
  | 'Disbursed'
  | 'Disbursement Rejected'
  | 'Rejected'
  | 'Returned for Correction'

export type LoanDocument = {
  name: string
  type: string
  size: number
  category?: string
}

export type GroupLoanMemberDocument = {
  memberId: string
  memberRecordId: string
  memberName: string
  name: string
  fileReference: string
}

export type LoanApplicationActivity = {
  action: string
  actor: string
  date: string
  note?: string
}

type WorkflowFields = {
  id: string
  status: LoanApplicationStatus
  submittedAt: string
  verificationStatus: 'Pending' | 'Verified' | 'Issues found'
  verificationOfficer: string
  verificationResult: string
  currentApprovalLevel: string
  assignedApprover: string
  internalNotes: string[]
  activity: LoanApplicationActivity[]
  applicationDecision?: 'Accepted' | 'Rejected' | null
  applicationDecisionByName?: string | null
  applicationDecisionAt?: string | null
  applicationDecisionNote?: string | null
  disbursementDecision?: 'Approved' | 'Rejected' | null
  disbursementDecisionByName?: string | null
  disbursementDecisionAt?: string | null
  disbursementDecisionNote?: string | null
  disbursementProofStatus?: 'Pending Upload' | 'Uploaded' | null
}

export type LoanDisbursementProof = {
  id: string
  fileName: string
  contentType: 'image/jpeg' | 'image/png' | 'image/webp'
  fileSize: number
  status: 'Uploaded'
  uploadedByName: string
  uploadedAt: string
  downloadUrl: string
  expiresIn: number
}

export type PersonalLoanApplicationDraft = {
  loanType: 'Personal'
  memberRecordId: string
  applicantName: string
  memberId: string
  mobileNumber: string
  branch: string
  requestedAmount: number
  purpose: string
  applicationDate: string
  assignedEmployee: string
  member: {
    registrationDate: string
    kycStatus: string
    existingActiveLoans?: number
    address: string
  }
  loan: {
    product: string
    duration: number
    durationUnit: 'Days' | 'Weeks' | 'Fortnights' | 'Months'
    remarks: string
  }
  interest: {
    method: InterestMethod
    annualRate: number
    processingFee: number
    insuranceCharge: number
    otherCharges: number
    penaltyAmount: number
    estimatedInterest: number
    estimatedTotalRepayment: number
    estimatedInstalment: number
  }
  repayment: {
    frequency: RepaymentFrequency
    customIntervalDays?: number
    firstRepaymentDate: string
    numberOfInstalments: number
    gracePeriod: string
    nonWorkingDayAdjustment: string
    roundingMethod: string
  }
  guarantor: {
    name: string
    relationship: string
    mobileNumber: string
    address: string
    identityVerificationStatus: string
  }
  documents: LoanDocument[]
}

export type GroupLoanApplicationDraft = {
  loanType: 'Group'
  applicantName: string
  memberId: string
  mobileNumber: string
  branch: string
  requestedAmount: number
  purpose: string
  applicationDate: string
  assignedEmployee: string
  group: {
    id: string
    name: string
    leaderId?: string
    leaderName: string
    memberCount: number
    meetingDay: string
    formedOn: string
    members: Array<{
      id: string
      name: string
      memberSince: string
      savingsBalance: number | null
      kycStatus: string
    }>
  }
  loan: {
    product: string
    tenureMonths: number
    tenure?: number
    tenureType?: 'Days' | 'Weeks' | 'Months'
    remarks: string
  }
  terms: {
    interestMethod: InterestMethod
    annualRate: number
    frequency: RepaymentFrequency
    customIntervalDays?: number
    processingFee: number
    insuranceCharge: number
    penaltyAmount: number
    gracePeriodDays: number
    memberAllocations: Array<{
      memberId: string
      amount: number
    }>
    firstRepaymentDate: string
    estimatedInterest: number
    estimatedTotalRepayment: number
    estimatedInstalment: number
    perMemberPrincipal: number
    perMemberInstalment: number
    numberOfInstalments: number
  }
  memberDocuments: GroupLoanMemberDocument[]
  documents: LoanDocument[]
}

export type PersonalLoanApplication = PersonalLoanApplicationDraft & WorkflowFields
export type GroupLoanApplication = GroupLoanApplicationDraft & WorkflowFields
export type LoanApplication = PersonalLoanApplication | GroupLoanApplication
export type PersonalLoanApplicationSummary = Pick<
  PersonalLoanApplication,
  | 'id'
  | 'status'
  | 'submittedAt'
  | 'verificationStatus'
  | 'verificationOfficer'
  | 'verificationResult'
  | 'currentApprovalLevel'
  | 'assignedApprover'
  | 'applicationDecisionByName'
  | 'applicationDecisionAt'
  | 'disbursementProofStatus'
  | 'loanType'
  | 'applicantName'
  | 'memberId'
  | 'mobileNumber'
  | 'branch'
  | 'requestedAmount'
  | 'purpose'
  | 'applicationDate'
  | 'assignedEmployee'
>
export type LoanApplicationListItem = PersonalLoanApplicationSummary | GroupLoanApplication
