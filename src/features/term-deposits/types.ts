export type RDStatus = 'Active' | 'Overdue' | 'Matured' | 'Closed' | 'Draft'
export type RDKycStatus = 'Verified' | 'Pending'
export type RDFrequency = 'Daily' | 'Weekly' | 'Monthly' | 'Yearly'

export type RDMember = {
  id: string
  name: string
  mobile: string
  branch: string
  groupName: string
  kycStatus: RDKycStatus
}

export type RDAccount = {
  id: string
  member: RDMember
  nomineeName: string
  nomineeRelationship: string
  nomineeDateOfBirth: string
  nomineeProof: string
  productName: string
  installmentAmount: number
  frequency: RDFrequency
  annualRate: number
  tenurePeriods: number
  lockPeriod: number
  lockPeriodFrequency: RDFrequency
  gracePeriodDays: number
  startDate: string
  maturityDate: string
  maturityAmount: number
  interestEarned: number
  paidInstallments: number
  collectedBy: string
  status: RDStatus
  daysOverdue: number
  payoutAmount?: number
  nextDueDate?: string | null
}

export type RDInstallment = {
  number: number
  dueDate: string
  amount: number
  status: 'Collected' | 'Today, collected' | 'Due' | 'Overdue'
  collectedAt?: string | null
}

export type RDAccountPayment = {
  id: string
  date: string
  amount: number
  paymentMethod: 'Cash' | 'Bank transfer' | 'UPI' | 'Cheque'
  reference?: string
  receivedBy?: string
}

export type RDCollector = {
  id: string
  name: string
}

export type RDClosure = {
  type: 'Maturity' | 'Early'
  payoutAmount: number
  reference: string
  reason: string
  closedBy: string
  closedAt: string
}

export type RDAccountDetails = RDAccount & {
  schedule: RDInstallment[]
  payments: RDAccountPayment[]
  nextDueDate: string | null
  totalCollected: number
  closure: RDClosure | null
}
