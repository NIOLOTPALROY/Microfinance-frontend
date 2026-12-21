export type LoanGroupMember = {
  id: string
  name: string
  memberSince: string
  savingsBalance: number
  kycStatus: 'Verified' | 'Pending'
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
}

export const demoLoanGroups: LoanGroup[] = [
  {
    id: 'GRP-2048',
    name: 'Udaya Women’s Group',
    branch: 'Main Branch',
    meetingDay: 'Wednesday',
    formedOn: '2023-08-14',
    leaderId: 'MEM-10482',
    status: 'Eligible',
    members: [
      { id: 'MEM-10482', name: 'Ananya Roy', memberSince: '2024-04-18', savingsBalance: 12500, kycStatus: 'Verified' },
      { id: 'MEM-10483', name: 'Kavita Das', memberSince: '2023-08-14', savingsBalance: 15800, kycStatus: 'Verified' },
      { id: 'MEM-10484', name: 'Mita Saha', memberSince: '2023-08-14', savingsBalance: 14200, kycStatus: 'Verified' },
      { id: 'MEM-10485', name: 'Rupa Nandi', memberSince: '2023-08-14', savingsBalance: 11600, kycStatus: 'Verified' },
      { id: 'MEM-10486', name: 'Soma Ghosh', memberSince: '2023-08-14', savingsBalance: 13900, kycStatus: 'Verified' },
    ],
  },
  {
    id: 'GRP-1982',
    name: 'Shakti Sangha',
    branch: 'North Branch',
    meetingDay: 'Friday',
    formedOn: '2024-02-05',
    leaderId: 'MEM-10041',
    status: 'Eligible',
    members: [
      { id: 'MEM-10041', name: 'Rekha Paul', memberSince: '2024-02-05', savingsBalance: 9200, kycStatus: 'Verified' },
      { id: 'MEM-10042', name: 'Mousumi Roy', memberSince: '2024-02-05', savingsBalance: 10800, kycStatus: 'Verified' },
      { id: 'MEM-10043', name: 'Puja Dey', memberSince: '2024-02-12', savingsBalance: 8700, kycStatus: 'Verified' },
      { id: 'MEM-10044', name: 'Tania Das', memberSince: '2024-02-05', savingsBalance: 11400, kycStatus: 'Pending' },
    ],
  },
  {
    id: 'GRP-1760',
    name: 'Pragati Mahila Dal',
    branch: 'South Branch',
    meetingDay: 'Tuesday',
    formedOn: '2022-11-18',
    leaderId: 'MEM-09731',
    status: 'Review required',
    members: [
      { id: 'MEM-09731', name: 'Nisha Dutta', memberSince: '2022-11-18', savingsBalance: 17200, kycStatus: 'Verified' },
      { id: 'MEM-09732', name: 'Bina Koley', memberSince: '2022-11-18', savingsBalance: 14600, kycStatus: 'Verified' },
      { id: 'MEM-09733', name: 'Lata Ghosh', memberSince: '2023-01-09', savingsBalance: 10300, kycStatus: 'Verified' },
      { id: 'MEM-09734', name: 'Sima Mondal', memberSince: '2022-11-18', savingsBalance: 12600, kycStatus: 'Verified' },
    ],
  },
]

export const demoGroupLoans: GroupLoanRecord[] = [
  { id: 'GLA-2026-0418', groupId: 'GRP-2048', groupName: 'Udaya Women’s Group', branch: 'Main Branch', principal: 250000, outstanding: 172500, instalment: 23800, frequency: 'Monthly', nextDue: '2026-12-10', daysOverdue: 0, status: 'Active' },
  { id: 'GLA-2026-0391', groupId: 'GRP-1982', groupName: 'Shakti Sangha', branch: 'North Branch', principal: 180000, outstanding: 117000, instalment: 17600, frequency: 'Monthly', nextDue: '2026-11-29', daysOverdue: 5, status: 'Overdue' },
  { id: 'GLA-2026-0336', groupId: 'GRP-1760', groupName: 'Pragati Mahila Dal', branch: 'South Branch', principal: 220000, outstanding: 94000, instalment: 14200, frequency: 'Fortnightly', nextDue: '2026-11-21', daysOverdue: 13, status: 'Overdue' },
  { id: 'GLA-2026-0278', groupId: 'GRP-2048', groupName: 'Udaya Women’s Group', branch: 'Main Branch', principal: 150000, outstanding: 0, instalment: 0, frequency: 'Monthly', nextDue: '—', daysOverdue: 0, status: 'Closed' },
  { id: 'GLA-2026-0412', groupId: 'GRP-1982', groupName: 'Shakti Sangha', branch: 'North Branch', principal: 200000, outstanding: 146000, instalment: 19200, frequency: 'Monthly', nextDue: '2026-12-06', daysOverdue: 0, status: 'Active' },
]
