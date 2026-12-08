export type EmiStatus = 'Paid' | 'Partially Paid' | 'Pending' | 'Overdue' | 'Advance Paid'
export type VerificationStatus = 'Submitted' | 'Pending Verification' | 'Verified' | 'Rejected' | 'Reconciliation Required'
export type PaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque' | 'Other'

export type CollectionRecord = {
  id: string
  memberId: string
  memberName: string
  photoUrl?: string
  mobile: string
  loanAccount: string
  loanType: string
  branch: string
  agent: string
  dueDate: string
  installmentNumber: number
  scheduledEmi: number
  previouslyPaid: number
  outstanding: number
  lateFeeDue?: number
  advanceBalance?: number
  status: EmiStatus
  paidAmount: number
}

export type PaymentAllocation = {
  installmentNumber: number
  scheduledAmount: number
  appliedAmount: number
  remainingAmount: number
}

export type CollectionPayment = {
  transactionId: string
  receiptNumber: string
  recordId: string
  memberId: string
  memberName: string
  loanAccount: string
  branch: string
  installmentNumber: number
  scheduledEmi: number
  amount: number
  lateFee?: number
  paymentDate: string
  paymentTime?: string
  paymentMethod: PaymentMethod
  transactionReference: string
  advanceApplied?: number
  agent: string
  remarks: string
  verificationStatus: VerificationStatus
  allocations: PaymentAllocation[]
  advanceAmount: number
  remainingBalance: number
  submittedAt: string
  submittedBy: string
  verificationHistory: string[]
}

export type AgentRecord = {
  id: string
  name: string
  employeeId: string
  branch: string
  area: string
  members: number
  dailyTarget: number
  collected: number
  pending: number
  transactions: number
}

export type OverdueRecord = {
  id: string
  memberId: string
  memberName: string
  loanAccount: string
  branch: string
  agent: string
  dueInstallment: number
  dueDate: string
  daysOverdue: number
  outstanding: number
  previousCollection: number
  followUpStatus: 'New Overdue' | 'Follow-up Required' | 'Contacted' | 'Promise to Pay' | 'Resolved'
}
