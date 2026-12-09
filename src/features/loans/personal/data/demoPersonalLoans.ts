export type LoanStatus = 'Pending' | 'Approved' | 'Disbursed' | 'Active' | 'Overdue' | 'Closed' | 'Draft'

export type LoanApplication = {
  id: string
  memberId: string
  memberName: string
  branch: string
  product: string
  amount: number
  interestMethod: 'Flat' | 'Reducing Balance'
  tenure: string
  date: string
  officer: string
  status: LoanStatus
}

export const demoApplications: LoanApplication[] = [
  { id: 'PLA-2026-1048', memberId: 'MEM-10482', memberName: 'Ananya Roy', branch: 'Main Branch', product: 'Micro Personal Loan', amount: 85000, interestMethod: 'Reducing Balance', tenure: '12 months', date: '2026-12-02', officer: 'Priya Sen', status: 'Pending' },
  { id: 'PLA-2026-1047', memberId: 'MEM-10461', memberName: 'Rahul Das', branch: 'North Branch', product: 'Quick Personal Loan', amount: 45000, interestMethod: 'Flat', tenure: '6 months', date: '2026-12-01', officer: 'Amit Paul', status: 'Approved' },
  { id: 'PLA-2026-1046', memberId: 'MEM-10398', memberName: 'Meera Nandi', branch: 'South Branch', product: 'Micro Personal Loan', amount: 120000, interestMethod: 'Reducing Balance', tenure: '18 months', date: '2026-11-29', officer: 'Debjani Roy', status: 'Disbursed' },
  { id: 'PLA-2026-1045', memberId: 'MEM-10375', memberName: 'Sanjay Ghosh', branch: 'East Branch', product: 'Emergency Loan', amount: 30000, interestMethod: 'Flat', tenure: '3 months', date: '2026-11-28', officer: 'Rohan Das', status: 'Overdue' },
  { id: 'PLA-2026-1044', memberId: 'MEM-10288', memberName: 'Priyanka Saha', branch: 'Main Branch', product: 'Micro Personal Loan', amount: 65000, interestMethod: 'Reducing Balance', tenure: '12 months', date: '2026-11-27', officer: 'Priya Sen', status: 'Active' },
  { id: 'PLA-2026-1043', memberId: 'MEM-10241', memberName: 'Arjun Mondal', branch: 'North Branch', product: 'Quick Personal Loan', amount: 50000, interestMethod: 'Flat', tenure: '9 months', date: '2026-11-25', officer: 'Amit Paul', status: 'Closed' },
  { id: 'PLA-2026-1042', memberId: 'MEM-10196', memberName: 'Fatima Begum', branch: 'South Branch', product: 'Micro Personal Loan', amount: 75000, interestMethod: 'Reducing Balance', tenure: '12 months', date: '2026-11-24', officer: 'Debjani Roy', status: 'Draft' },
]

export const demoMembers = [
  { id: 'MEM-10482', name: 'Ananya Roy', mobile: '9876543210', branch: 'Main Branch', registration: '2024-04-18', kyc: 'Verified', activeLoans: 1, address: '12 Lake View Road, Kolkata' },
  { id: 'MEM-10461', name: 'Rahul Das', mobile: '9830012345', branch: 'North Branch', registration: '2024-05-09', kyc: 'Verified', activeLoans: 0, address: '44 Shyambazar Lane, Kolkata' },
  { id: 'MEM-10398', name: 'Meera Nandi', mobile: '9903128745', branch: 'South Branch', registration: '2023-11-21', kyc: 'Verified', activeLoans: 1, address: '8 Garia Main Road, Kolkata' },
]

export const monthlyApplications = [
  { month: 'Jan', applications: 42, disbursement: 31 },
  { month: 'Feb', applications: 48, disbursement: 38 },
  { month: 'Mar', applications: 45, disbursement: 41 },
  { month: 'Apr', applications: 58, disbursement: 46 },
  { month: 'May', applications: 62, disbursement: 52 },
  { month: 'Jun', applications: 56, disbursement: 49 },
  { month: 'Jul', applications: 68, disbursement: 57 },
  { month: 'Aug', applications: 74, disbursement: 63 },
  { month: 'Sep', applications: 69, disbursement: 61 },
  { month: 'Oct', applications: 82, disbursement: 71 },
  { month: 'Nov', applications: 91, disbursement: 78 },
  { month: 'Dec', applications: 88, disbursement: 75 },
]
