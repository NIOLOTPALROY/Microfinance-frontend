export type LoanGroupMember = {
  id: string
  name: string
  memberSince: string
  savingsBalance: number | null
  kycStatus: 'Verified' | 'Pending'
  isLeader?: boolean
  isTreasurer?: boolean
}

export type LoanGroup = {
  id: string
  name: string
  branch: string
  meetingDay?: string
  formedOn: string
  status: 'Eligible' | 'Review required'
  members: LoanGroupMember[]
  leaderId?: string
  treasurerId?: string
  assignedAgentId?: string
  assignedAgentName?: string
  center?: string
  meetingTime?: string
  meetingPlace?: string
}

export type GroupLoanRecord = {
  id: string
  groupId: string
  groupName: string
  branch: string
  principal: number
  outstanding: number
  instalment: number
  frequency: 'Weekly' | 'Fortnightly' | 'Monthly'
  nextDue: string
  daysOverdue: number
  status: 'Active' | 'Overdue' | 'Closed'
  memberAllocations?: Array<{
    memberId: string
    memberName: string
    memberNumber: string
    principal: number
    processingFee: number
    insuranceCharge: number
    netDisbursement: number
  }>
}
