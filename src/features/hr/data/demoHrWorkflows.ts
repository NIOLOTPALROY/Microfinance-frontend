export const hrWorkflowPageNames = ['Offer Letters', 'Joining Letters', 'Attendance', 'Leave Management', 'Salary Management', 'Salary Slips', 'HR Reports'] as const
export type HrWorkflowPageName = (typeof hrWorkflowPageNames)[number]

export type DemoOfferLetter = {
  id: string
  employeeName: string
  employeeId: string
  designation: string
  department: string
  branchName: string
  issueDate: string
  joiningDate: string
  status: 'Accepted' | 'Awaiting Response' | 'Draft'
}

export type DemoJoiningLetter = {
  id: string
  employeeName: string
  employeeId: string
  designation: string
  branchName: string
  joiningDate: string
  issueDate: string
  status: 'Issued' | 'Acknowledged'
}

export const demoOfferLetters: DemoOfferLetter[] = [
  {
    id: 'OFR-2026-014',
    employeeName: 'Nandita Ghosh',
    employeeId: 'DT-EMP-1004',
    designation: 'HR Assistant',
    department: 'Human Resources',
    branchName: 'Main Branch',
    issueDate: '2026-11-20',
    joiningDate: '2026-12-01',
    status: 'Accepted',
  },
  {
    id: 'OFR-2026-015',
    employeeName: 'Rohan Dey',
    employeeId: 'Candidate',
    designation: 'Operations Associate',
    department: 'Operations',
    branchName: 'North Branch',
    issueDate: '2026-11-28',
    joiningDate: '2026-12-15',
    status: 'Awaiting Response',
  },
  {
    id: 'OFR-2026-016',
    employeeName: 'Farah Ahmed',
    employeeId: 'Candidate',
    designation: 'Field Officer',
    department: 'Field Operations',
    branchName: 'South Branch',
    issueDate: '2026-12-02',
    joiningDate: '2026-12-26',
    status: 'Draft',
  },
  {
    id: 'OFR-2024-006',
    employeeName: 'Amit Paul',
    employeeId: 'DT-EMP-1002',
    designation: 'Field Officer',
    department: 'Field Operations',
    branchName: 'North Branch',
    issueDate: '2024-06-03',
    joiningDate: '2024-06-17',
    status: 'Accepted',
  },
]

export const demoJoiningLetters: DemoJoiningLetter[] = [
  {
    id: 'JOIN-2026-004',
    employeeName: 'Nandita Ghosh',
    employeeId: 'DT-EMP-1004',
    designation: 'HR Assistant',
    branchName: 'Main Branch',
    joiningDate: '2026-12-01',
    issueDate: '2026-11-27',
    status: 'Acknowledged',
  },
  {
    id: 'JOIN-2024-003',
    employeeName: 'Amit Paul',
    employeeId: 'DT-EMP-1002',
    designation: 'Field Officer',
    branchName: 'North Branch',
    joiningDate: '2024-06-17',
    issueDate: '2024-06-14',
    status: 'Acknowledged',
  },
  {
    id: 'JOIN-2022-002',
    employeeName: 'Priya Sen',
    employeeId: 'DT-EMP-1001',
    designation: 'Branch Manager',
    branchName: 'Main Branch',
    joiningDate: '2022-04-04',
    issueDate: '2022-03-30',
    status: 'Acknowledged',
  },
  {
    id: 'JOIN-2021-001',
    employeeName: 'Debjani Roy',
    employeeId: 'DT-EMP-1003',
    designation: 'HR Manager',
    branchName: 'South Branch',
    joiningDate: '2021-11-08',
    issueDate: '2021-11-04',
    status: 'Issued',
  },
]
